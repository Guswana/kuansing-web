
import "server-only";

import {
  createHmac,
  timingSafeEqual,
  randomUUID,
} from "node:crypto";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { supabase } from "@/lib/supabase/server";

import {
  SIKUANSING_APPLICATION_NAME,
} from "@/lib/sikuansing/registry";

const COOKIE_NAME = "sikuansing_hub_session";
const SESSION_DURATION = 8 * 60 * 60;

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;

  if (!secret) {
    throw new Error("SESSION_SECRET belum dikonfigurasi.");
  }

  return secret;
}

function sign(value: string): string {
  return createHmac("sha256", getSecret())
    .update(value)
    .digest("base64url");
}

function createToken(
  sessionId: string,
  userId: string,
  expiresAt: number
): string {
  const payload = `${sessionId}.${userId}.${expiresAt}`;

  return `${payload}.${sign(payload)}`;
}

function verifyToken(token: string) {
  const parts = token.split(".");

  if (parts.length !== 4) {
    return null;
  }

  const [sessionId, userId, expires, signature] = parts;

  if (!sessionId || !userId || !expires || !signature) {
    return null;
  }

  const payload = `${sessionId}.${userId}.${expires}`;
  const expected = sign(payload);

  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (actualBuffer.length !== expectedBuffer.length) {
    return null;
  }

  if (!timingSafeEqual(actualBuffer, expectedBuffer)) {
    return null;
  }

  const expiresAt = Number(expires);

  if (!Number.isSafeInteger(expiresAt)) {
    return null;
  }

  if (expiresAt <= Math.floor(Date.now() / 1000)) {
    return null;
  }

  return {
    sessionId,
    userId,
    expiresAt,
  };
}

/**
 * Mengambil application_id milik SIKUANSING.
 */
async function getSikuansingApplicationId(): Promise<string> {
  const { data, error } = await supabase
    .from("applications")
    .select("application_id")
    .eq("application_name", SIKUANSING_APPLICATION_NAME)
    .maybeSingle();

  if (error) {
    console.error(
      "Gagal mengambil aplikasi SIKUANSING:",
      error
    );

    throw new Error(
      "Gagal mengambil data aplikasi SIKUANSING."
    );
  }

  if (!data) {
    throw new Error(
      "Aplikasi SIKUANSING tidak ditemukan di database."
    );
  }

  return data.application_id;
}

/**
 * Memastikan akun merupakan Admin Hub yang aktif
 * dan memiliki permission penuh terhadap SIKUANSING.
 */
async function validateAdminHub(userId: string) {
  const { data: user, error: userError } = await supabase
    .from("users")
    .select(`
      user_id,
      user_name,
      user_role,
      user_status
    `)
    .eq("user_id", userId)
    .eq("user_role", "admin_hub")
    .eq("user_status", "active")
    .maybeSingle();

  if (userError || !user) {
    return null;
  }

  const applicationId = await getSikuansingApplicationId();

  const { data: permission, error: permissionError } =
    await supabase
      .from("applications_permissions")
      .select(`
        application_permission_admin,
        application_permission_access
      `)
      .eq("user_id", userId)
      .eq("application_id", applicationId)
      .eq("application_permission_admin", "active")
      .eq("application_permission_access", "active")
      .maybeSingle();

  if (permissionError || !permission) {
    return null;
  }

  return user;
}

/**
 * Membuat session baru untuk Admin Hub.
 */
export async function createAdminHubSession(
  userId: string
): Promise<string> {
  // Validasi akun dan hak akses sebelum membuat session.
  const user = await validateAdminHub(userId);

  if (!user) {
    throw new Error(
      "Akun tidak memiliki hak akses Admin Hub SIKUANSING."
    );
  }

  const applicationId = await getSikuansingApplicationId();

  // Pastikan sesi aktif lama (kedaluwarsa atau dari aplikasi lain) dinonaktifkan terlebih dahulu
  // agar constraint satu sesi aktif global (uq_user_sessions_one_active_per_user) selalu terjaga.
  const { data: priorSessions } = await supabase
    .from("user_sessions")
    .select("user_session_id, expires_at")
    .eq("user_id", userId)
    .eq("user_session_status", "active");

  if (priorSessions && priorSessions.length > 0) {
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    for (const prev of priorSessions) {
      const isExpired = new Date(prev.expires_at).getTime() <= nowMs;
      await supabase
        .from("user_sessions")
        .update({
          user_session_status: "non_active",
          last_activity_at: nowIso,
        })
        .eq("user_session_id", prev.user_session_id);
      await supabase.from("session_logs").insert({
        user_session_id: prev.user_session_id,
        time_log: nowIso,
        activity: isExpired ? "expired" : "revoked",
      });
    }
  }

  const now = new Date();

  const expiresAt = new Date(
    now.getTime() + SESSION_DURATION * 1000
  );

  const sessionId = randomUUID();

  const { error } = await supabase
    .from("user_sessions")
    .insert({
      user_session_id: sessionId,
      user_id: userId,
      application_id: applicationId,
      user_session_status: "active",
      created_at: now.toISOString(),
      expires_at: expiresAt.toISOString(),
      last_activity_at: now.toISOString(),
    });

  if (error) {
    console.error(
      "Gagal membuat session Admin Hub:",
      error
    );

    throw new Error(
      `Gagal membuat session: ${error.message}`
    );
  }

  // Membuat token bertanda tangan HMAC.
  const expiresUnix = Math.floor(
    expiresAt.getTime() / 1000
  );

  const token = createToken(
    sessionId,
    userId,
    expiresUnix
  );

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  return sessionId;
}

/**
 * Mengambil session Admin Hub yang sedang aktif.
 */

export async function getAdminHubSession() {
  // Menunggu request aktual sebelum menggunakan
  await connection();
  // cookies dan Date.now() untuk validasi session.

  const cookieStore = await cookies();

  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  let session;

  try {
    session = verifyToken(token);
  } catch (error) {
    console.error("Verifikasi token gagal:", error);
    return null;
  }

  if (!session) {
    return null;
  }

  // Mengambil application_id SIKUANSING.
  const applicationId = await getSikuansingApplicationId();

  // Memeriksa session pada database.
  const { data, error } = await supabase
    .from("user_sessions")
    .select(`
      user_session_id,
      user_id,
      application_id,
      user_session_status,
      expires_at
    `)
    .eq("user_session_id", session.sessionId)
    .eq("user_id", session.userId)
    .eq("application_id", applicationId)
    .eq("user_session_status", "active")
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (error) {
    console.error("Pemeriksaan session gagal:", error);
    return null;
  }

  if (!data) {
    return null;
  }

  // Memvalidasi kembali role, status, dan permission.
  const user = await validateAdminHub(session.userId);

  if (!user) {
    return null;
  }

  return {
    ...user,
    sessionId: data.user_session_id,
  };
}


/**
 * Memproteksi halaman khusus Admin Hub.
 */
export async function requireAdminHub() {
  const user = await getAdminHubSession();

  if (!user) {
    redirect("/sikuansing/login");
  }

  return user;
}

/**
 * Mengakhiri session Admin Hub.
 */
export async function destroyAdminHubSession(): Promise<void> {
  const cookieStore = await cookies();

  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (token) {
    let session = null;

    try {
      session = verifyToken(token);
    } catch {
      session = null;
    }

    if (session) {
      const now = new Date().toISOString();

      const { error: updateError } = await supabase
        .from("user_sessions")
        .update({
          user_session_status: "non_active",
          last_activity_at: now,
        })
        .eq("user_session_id", session.sessionId)
        .eq("user_id", session.userId)
        .eq("user_session_status", "active");

      if (updateError) {
        console.error(
          "Gagal mengakhiri session:",
          updateError
        );
      }

      const { error: logError } = await supabase
        .from("session_logs")
        .insert({
          user_session_id: session.sessionId,
          time_log: now,
          activity: "logout",
        });

      if (logError) {
        console.error(
          "Gagal mencatat aktivitas logout:",
          logError
        );
      }
    }
  }

  cookieStore.delete(COOKIE_NAME);
}
