import "server-only";

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase/server";
import { io } from "next/cache";
import {
  SICAKEP_APPLICATION_NAME,
  SICAKEP_SESSION_COOKIE,
  SICAKEP_SESSION_DURATION_SECONDS,
} from "@/lib/sicakep/constants";

export type SicakepMode = "pegawai" | "admin";
export type SicakepRole = "admin_hub" | "admin_application" | "pegawai";

export interface SicakepSession {
  sessionId: string;
  userId: string;
  userName: string;
  userRole: SicakepRole;
  mode: SicakepMode;
  namaPegawai: string | null;
  nip: string | null;
  jabatan: string | null;
}

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value) throw new Error("SESSION_SECRET belum dikonfigurasi.");
  return value;
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function compare(a: string, b: string) {
  const aa = Buffer.from(a);
  const bb = Buffer.from(b);
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}

function tokenFor(sessionId: string, userId: string, mode: SicakepMode, expires: number) {
  const payload = `${sessionId}.${userId}.${mode}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

async function parseToken(token: string) {
  const parts = token.split(".");
  if (parts.length !== 5) return null;

  const [sessionId, userId, mode, expiresText, signature] = parts;

  if (
    !sessionId ||
    !userId ||
    (mode !== "pegawai" && mode !== "admin") ||
    !expiresText ||
    !signature
  ) {
    return null;
  }

  const payload = `${sessionId}.${userId}.${mode}.${expiresText}`;

  if (!compare(signature, sign(payload))) return null;

  const expires = Number(expiresText);

  await io();

  if (
    !Number.isSafeInteger(expires) ||
    expires <= Math.floor(Date.now() / 1000)
  ) {
    return null;
  }

  return {
    sessionId,
    userId,
    mode: mode as SicakepMode,
  };
}

export async function getSicakepApplicationId(): Promise<string> {
  const { data, error } = await supabase
    .from("applications")
    .select("application_id, application_name")
    .ilike("application_name", "Sicakep")
    .maybeSingle();

  if (error) {
    throw new Error(
      `Gagal membaca aplikasi Sicakep: ${error.message}`
    );
  }

  if (!data) {
    throw new Error(
      "Aplikasi Sicakep tidak ditemukan pada tabel applications."
    );
  }

  return data.application_id;
}

async function getPermission(userId: string, applicationId: string) {
  const { data, error } = await supabase
    .from("applications_permissions")
    .select("application_permission_admin, application_permission_access")
    .eq("user_id", userId)
    .eq("application_id", applicationId)
    .maybeSingle();
  if (error) throw new Error(`Gagal memeriksa hak akses SIC A KEP: ${error.message}`);
  return data;
}

export async function createSicakepSession(userId: string, mode: SicakepMode) {
  const applicationId = await getSicakepApplicationId();
  const { data: user, error: userError } = await supabase
    .from("users")
    .select("user_id, user_name, user_role, user_status")
    .eq("user_id", userId)
    .eq("user_status", "active")
    .maybeSingle();

  if (userError || !user) throw new Error("Akun tidak aktif atau tidak ditemukan.");

  const permission = await getPermission(userId, applicationId);
  const role = user.user_role as SicakepRole;

  if (mode === "admin") {
    const allowed =
      role === "admin_hub" ||
      (role === "admin_application" && permission?.application_permission_admin === "active") ||
      (role === "pegawai" && permission?.application_permission_admin === "active");
    if (!allowed) throw new Error("Akun tidak memiliki hak Admin SIC A KEP.");
  } else {
    if (role !== "pegawai" || permission?.application_permission_access !== "active") {
      throw new Error("Akun tidak memiliki hak akses pegawai SIC A KEP.");
    }
  }

  // Schema SIKUANSING hanya mengizinkan satu session aktif global per user.
  const { data: activeRows, error: activeError } = await supabase
    .from("user_sessions")
    .select("user_session_id, expires_at")
    .eq("user_id", userId)
    .eq("user_session_status", "active");
  if (activeError) throw new Error(`Gagal memeriksa session aktif: ${activeError.message}`);

  const now = new Date();
  const nowIso = now.toISOString();
  for (const row of activeRows ?? []) {
    await supabase.from("user_sessions").update({
      user_session_status: "non_active",
      last_activity_at: nowIso,
    }).eq("user_session_id", row.user_session_id).eq("user_session_status", "active");

    await supabase.from("session_logs").insert({
      user_session_id: row.user_session_id,
      time_log: nowIso,
      activity: new Date(row.expires_at).getTime() <= now.getTime() ? "expired" : "revoked",
    });
  }

  const sessionId = randomUUID();
  const expiresAt = new Date(now.getTime() + SICAKEP_SESSION_DURATION_SECONDS * 1000);
  const { error: insertError } = await supabase.from("user_sessions").insert({
    user_session_id: sessionId,
    user_id: userId,
    application_id: applicationId,
    user_session_status: "active",
    created_at: nowIso,
    expires_at: expiresAt.toISOString(),
    last_activity_at: nowIso,
  });
  if (insertError) throw new Error(`Gagal membuat session SIC A KEP: ${insertError.message}`);

  await supabase.from("session_logs").insert({
    user_session_id: sessionId,
    time_log: nowIso,
    activity: "login",
  });

  const cookieStore = await cookies();
  cookieStore.set(
    SICAKEP_SESSION_COOKIE,
    tokenFor(sessionId, userId, mode, Math.floor(expiresAt.getTime() / 1000)),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    }
  );
}

export async function getSicakepSession(): Promise<SicakepSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SICAKEP_SESSION_COOKIE)?.value;

  if (!token) return null;

  // Parse token secara asynchronous
  type ParsedToken = Awaited<ReturnType<typeof parseToken>>;
  let parsed: ParsedToken;

  try {
    parsed = await parseToken(token);
  } catch {
    return null;
  }

  if (!parsed) return null;

  let applicationId: string;

  try {
    applicationId = await getSicakepApplicationId();
  } catch {
    return null;
  }

  // Validasi session pada database
  const { data: session, error: sessionError } = await supabase
    .from("user_sessions")
    .select("user_session_id")
    .eq("user_session_id", parsed.sessionId)
    .eq("user_id", parsed.userId)
    .eq("application_id", applicationId)
    .eq("user_session_status", "active")
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (sessionError || !session) return null;

  // Validasi akun pengguna
  const { data: user, error: userError } = await supabase
    .from("users")
    .select("user_id, user_name, user_role, user_status")
    .eq("user_id", parsed.userId)
    .eq("user_status", "active")
    .maybeSingle();

  if (userError || !user) return null;

  // Validasi permission aplikasi
  const permission = await getPermission(user.user_id, applicationId);
  const role = user.user_role as SicakepRole;

  if (parsed.mode === "admin") {
    const allowed =
      role === "admin_hub" ||
      (
        (role === "admin_application" || role === "pegawai") &&
        permission?.application_permission_admin === "active"
      );

    if (!allowed) return null;
  } else {
    if (
      role !== "pegawai" ||
      permission?.application_permission_access !== "active"
    ) {
      return null;
    }
  }

  // Mengambil profil pegawai
  let namaPegawai: string | null = null;
  let nip: string | null = null;
  let jabatan: string | null = null;

  if (role === "pegawai") {
    const { data: profile } = await supabase
      .from("user_pegawai")
      .select(
        "user_pegawai_nama_lengkap, user_pegawai_nip, user_pegawai_jabatan_id"
      )
      .eq("user_id", user.user_id)
      .maybeSingle();

    if (!profile) return null;

    namaPegawai = profile.user_pegawai_nama_lengkap;
    nip = profile.user_pegawai_nip;

    if (profile.user_pegawai_jabatan_id) {
      const { data: position } = await supabase
        .from("user_pegawai_jabatan")
        .select("user_pegawai_jabatan_nama")
        .eq(
          "user_pegawai_jabatan_id",
          profile.user_pegawai_jabatan_id
        )
        .maybeSingle();

      jabatan = position?.user_pegawai_jabatan_nama ?? null;
    }
  }

  return {
    sessionId: session.user_session_id,
    userId: user.user_id,
    userName: user.user_name,
    userRole: role,
    mode: parsed.mode,
    namaPegawai,
    nip,
    jabatan,
  };
}


export async function destroySicakepSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SICAKEP_SESSION_COOKIE)?.value;

  if (token) {
    type ParsedToken = Awaited<ReturnType<typeof parseToken>>;
    let parsed: ParsedToken = null;

    try {
      parsed = await parseToken(token);
    } catch {
      parsed = null;
    }

    if (parsed) {
      const now = new Date().toISOString();

      await supabase
        .from("user_sessions")
        .update({
          user_session_status: "non_active",
          last_activity_at: now,
        })
        .eq("user_session_id", parsed.sessionId)
        .eq("user_id", parsed.userId)
        .eq("user_session_status", "active");

      await supabase.from("session_logs").insert({
        user_session_id: parsed.sessionId,
        time_log: now,
        activity: "logout",
      });
    }
  }

  cookieStore.delete(SICAKEP_SESSION_COOKIE);
}

export async function requireSicakepPegawai() {
  const session = await getSicakepSession();
  if (!session || session.mode !== "pegawai") redirect("/sicakep/login");
  return session;
}

export async function requireSicakepAdmin() {
  const session = await getSicakepSession();
  if (!session || session.mode !== "admin") redirect("/sicakep/login");
  return session;
}
