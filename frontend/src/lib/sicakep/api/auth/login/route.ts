"use server";

import bcrypt from "bcryptjs";
import { supabase } from "@/lib/supabase/server";
import {
  getSicakepApplicationId,
  createSicakepSession,
  type SicakepMode,
} from "@/lib/sicakep/session";

const INVALID = "Username atau kata sandi tidak sesuai.";

type LoginResult =
  | {
      success: true;
      redirectTo: string;
    }
  | {
      success: false;
      error: string;
    };

interface LoginInput {
  username: string;
  password: string;
  mode: SicakepMode;
}

export async function loginSicakep(
  input: LoginInput
): Promise<LoginResult> {
  try {
    const username = input.username.trim();
    const password = input.password;
    const mode = input.mode;

    if (!username || !password || !["pegawai", "admin"].includes(mode)) {
      return {
        success: false,
        error: "Username, kata sandi, dan jenis akses wajib diisi.",
      };
    }

    // 1. Periksa akun pengguna
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("user_id, user_name, user_role, user_status")
      .ilike("user_name", username)
      .eq("user_status", "active")
      .maybeSingle();

    if (userError) {
      throw new Error(`Gagal memeriksa akun: ${userError.message}`);
    }

    if (!user) {
      return { success: false, error: INVALID };
    }

    // 2. Periksa aplikasi SIC A KEP
    const applicationId = await getSicakepApplicationId();

    // 3. Periksa permission pengguna
    const { data: permission, error: permissionError } = await supabase
      .from("applications_permissions")
      .select(
        "application_permission_admin, application_permission_access"
      )
      .eq("user_id", user.user_id)
      .eq("application_id", applicationId)
      .maybeSingle();

    if (permissionError) {
      throw new Error("Gagal memeriksa hak akses SIC A KEP.");
    }

    // 4. Validasi hak akses berdasarkan jenis login
    if (mode === "admin") {
      const allowed =
        user.user_role === "admin_hub" ||
        (
          (user.user_role === "admin_application" ||
            user.user_role === "pegawai") &&
          permission?.application_permission_admin === "active"
        );

      if (!allowed) {
        return {
          success: false,
          error: "Akun ini tidak memiliki hak Admin SIC A KEP.",
        };
      }
    } else {
      if (
        user.user_role !== "pegawai" ||
        permission?.application_permission_access !== "active"
      ) {
        return {
          success: false,
          error: "Akun belum memiliki akses pegawai SIC A KEP.",
        };
      }
    }

    // 5. Ambil password dari tabel sesuai jenis akun
    let storedPassword: string | null = null;

    if (user.user_role === "pegawai") {
      const { data: credential, error: credentialError } = await supabase
        .from("user_pegawai")
        .select("user_pegawai_password")
        .eq("user_id", user.user_id)
        .maybeSingle();

      if (credentialError) {
        throw new Error("Gagal mengambil kredensial pegawai.");
      }

      storedPassword = credential?.user_pegawai_password ?? null;
    } else {
      const { data: credential, error: credentialError } = await supabase
        .from("user_admin")
        .select("user_admin_password")
        .eq("user_id", user.user_id)
        .maybeSingle();

      if (credentialError) {
        throw new Error("Gagal mengambil kredensial admin.");
      }

      storedPassword = credential?.user_admin_password ?? null;
    }

    // 6. Verifikasi password
    if (
      !storedPassword ||
      !(await bcrypt.compare(password, storedPassword))
    ) {
      return { success: false, error: INVALID };
    }

    // 7. Buat session SIC A KEP
    await createSicakepSession(user.user_id, mode);

    return {
      success: true,
      redirectTo:
        mode === "admin"
          ? "/sicakep/admin/butir-kegiatan"
          : "/sicakep/buat-ckp",
    };
  } catch (error) {
    console.error("SIC A KEP Login Error:", error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat login SICAKEP.",
    };
  }
}
