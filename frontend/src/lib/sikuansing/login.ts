"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";

import { supabase } from "@/lib/supabase/server";
import { createAdminHubSession } from "@/lib/sikuansing/session";
import {
  SIKUANSING_DASHBOARD_URL,
} from "@/lib/sikuansing/registry";

export type LoginState = {
  error?: string;
};

const INVALID_LOGIN_MESSAGE =
  "Username atau password tidak sesuai.";

export async function loginAdminHub(
  _previousState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const username = String(
    formData.get("username") ?? ""
  ).trim();

  const password = String(
    formData.get("password") ?? ""
  );

  if (!username || !password) {
    return {
      error: "Username dan password wajib diisi.",
    };
  }

  // 1. Cari akun Admin Hub yang aktif.
  const { data: user, error: userError } = await supabase
    .from("users")
    .select(`
      user_id,
      user_name,
      user_role,
      user_status
    `)
    .eq("user_name", username)
    .eq("user_role", "admin_hub")
    .eq("user_status", "active")
    .maybeSingle();

  if (userError) {
    console.error(
      "Pemeriksaan pengguna Admin Hub gagal:",
      userError
    );

    return {
      error: "Terjadi kesalahan saat memeriksa akun.",
    };
  }

  if (!user) {
    return {
      error: INVALID_LOGIN_MESSAGE,
    };
  }

  // 2. Ambil password hash dari tabel user_admin.
  const { data: admin, error: adminError } = await supabase
    .from("user_admin")
    .select("user_admin_password")
    .eq("user_id", user.user_id)
    .maybeSingle();

  if (adminError) {
    console.error(
      "Pemeriksaan data password Admin Hub gagal:",
      adminError
    );

    return {
      error: "Terjadi kesalahan saat memeriksa akun.",
    };
  }

  if (!admin?.user_admin_password) {
    return {
      error: INVALID_LOGIN_MESSAGE,
    };
  }

  // 3. Verifikasi password.
  let passwordValid = false;

  try {
    passwordValid = await bcrypt.compare(
      password,
      admin.user_admin_password
    );
  } catch (error) {
    console.error("Verifikasi password gagal:", error);

    return {
      error: "Terjadi kesalahan saat memverifikasi password.",
    };
  }

  if (!passwordValid) {
    return {
      error: INVALID_LOGIN_MESSAGE,
    };
  }

  // 4. Buat session.
  // Fungsi ini juga memeriksa permission Admin Hub
  // terhadap aplikasi SIKUANSING.
  let sessionId: string;

  try {
    sessionId = await createAdminHubSession(user.user_id);
  } catch (error) {
    console.error(
      "Pembuatan session Admin Hub gagal:",
      error
    );

    return {
      error:
        error instanceof Error
          ? error.message
          : "Gagal membuat session Admin Hub.",
    };
  }

  // 5. Catat aktivitas login.
  const { error: logError } = await supabase
    .from("session_logs")
    .insert({
      user_session_id: sessionId,
      time_log: new Date().toISOString(),
      activity: "login",
    });

  if (logError) {
    console.error(
      "Gagal mencatat aktivitas login:",
      logError
    );
  }

  // 6. Arahkan ke dashboard SIKUANSING.
  redirect(SIKUANSING_DASHBOARD_URL);
}