"use server";

import "server-only";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";

import { supabase } from "@/lib/supabase/server";
import { requireAdminHub } from "@/lib/sikuansing/session";

import type {
  UserFormPayload,
  UserListItem,
  UserManagementData,
  UserActionResult,
  UserStatus,
} from "@/types/user";

const USER_PAGE_PATH = "/sikuansing/pengguna";

/**
 * Memastikan hanya Admin Hub yang dapat
 * melakukan pengelolaan pengguna.
 */
async function authorizeAdminHub() {
  await requireAdminHub();
}

/**
 * Mengambil seluruh data pengguna dan master pegawai.
 */
export async function getUsers(): Promise<UserManagementData> {
  await authorizeAdminHub();

  const [
    usersResult,
    employeesResult,
    pangkatResult,
    jabatanResult,
    golonganResult,
  ] = await Promise.all([
    supabase
      .from("users")
      .select(`
        user_id,
        user_name,
        user_role,
        user_status,
        created_at
      `)
      .order("created_at", { ascending: false }),

    supabase
      .from("user_pegawai")
      .select(`
        user_id,
        user_pegawai_nip,
        user_pegawai_nama_lengkap,
        user_pegawai_pangkat,
        user_pegawai_jabatan_id,
        user_pegawai_golongan_id
      `),

    supabase
      .from("user_pegawai_pangkat")
      .select(`
        user_pegawai_pangkat_id,
        user_pegawai_pangkat_nama
      `)
      .order("user_pegawai_pangkat_nama"),

    supabase
      .from("user_pegawai_jabatan")
      .select(`
        user_pegawai_jabatan_id,
        user_pegawai_jabatan_nama
      `)
      .order("user_pegawai_jabatan_nama"),

    supabase
      .from("user_pegawai_golongan")
      .select(`
        user_pegawai_golongan_id,
        user_pegawai_golongan_nama
      `)
      .order("user_pegawai_golongan_nama"),
  ]);

  if (usersResult.error) {
    console.error(usersResult.error);
    throw new Error("Gagal mengambil data pengguna.");
  }

  if (employeesResult.error) {
    console.error(employeesResult.error);
    throw new Error("Gagal mengambil data pegawai.");
  }

  if (pangkatResult.error || jabatanResult.error || golonganResult.error) {
    console.error({
      pangkat: pangkatResult.error,
      jabatan: jabatanResult.error,
      golongan: golonganResult.error,
    });

    throw new Error("Gagal mengambil master data pegawai.");
  }

  const pangkatMap = new Map(
    (pangkatResult.data ?? []).map((item) => [
      item.user_pegawai_pangkat_id,
      item.user_pegawai_pangkat_nama,
    ])
  );

  const jabatanMap = new Map(
    (jabatanResult.data ?? []).map((item) => [
      item.user_pegawai_jabatan_id,
      item.user_pegawai_jabatan_nama,
    ])
  );

  const golonganMap = new Map(
    (golonganResult.data ?? []).map((item) => [
      item.user_pegawai_golongan_id,
      item.user_pegawai_golongan_nama,
    ])
  );

  const employeeMap = new Map(
    (employeesResult.data ?? []).map((item) => [
      item.user_id,
      item,
    ])
  );

  const users: UserListItem[] = (usersResult.data ?? []).map((user) => {
    const employee = employeeMap.get(user.user_id);

    return {
      user_id: user.user_id,
      user_name: user.user_name,
      user_role: user.user_role as UserListItem["user_role"],
      user_status: user.user_status as UserStatus,
      created_at: user.created_at,

      pegawai: employee
        ? {
            nip: employee.user_pegawai_nip,
            nama_lengkap: employee.user_pegawai_nama_lengkap,
            pangkat:
              pangkatMap.get(employee.user_pegawai_pangkat ?? "") ?? "-",
            jabatan:
              jabatanMap.get(employee.user_pegawai_jabatan_id ?? "") ?? "-",
            golongan:
              golonganMap.get(employee.user_pegawai_golongan_id ?? "") ?? "-",
          }
        : null,
    };
  });

  return {
    users,

    pangkat: (pangkatResult.data ?? []).map((item) => ({
      id: item.user_pegawai_pangkat_id,
      nama: item.user_pegawai_pangkat_nama,
    })),

    jabatan: (jabatanResult.data ?? []).map((item) => ({
      id: item.user_pegawai_jabatan_id,
      nama: item.user_pegawai_jabatan_nama,
    })),

    golongan: (golonganResult.data ?? []).map((item) => ({
      id: item.user_pegawai_golongan_id,
      nama: item.user_pegawai_golongan_nama,
    })),
  };
}

/**
 * Validasi dasar formulir.
 */
function validateUserPayload(
  payload: UserFormPayload,
  isCreate: boolean
): string | null {
  if (
    !payload.user_name.trim() ||
    !payload.nip.trim() ||
    !payload.nama_lengkap.trim()
  ) {
    return "Username, NIP, dan nama lengkap wajib diisi.";
  }

  if (!payload.pangkat_id || !payload.jabatan_id || !payload.golongan_id) {
    return "Pangkat, jabatan, dan golongan wajib dipilih.";
  }

  if (isCreate && !payload.password.trim()) {
    return "Password wajib diisi untuk pengguna baru.";
  }

  if (payload.password && payload.password.length < 8) {
    return "Password minimal 8 karakter.";
  }

  if (!["active", "non_active"].includes(payload.user_status)) {
    return "Status pengguna tidak valid.";
  }

  return null;
}

/**
 * Memastikan target benar-benar akun pegawai.
 * Administrator tidak boleh dimodifikasi.
 */
async function getEditableEmployee(userId: string) {
  const { data, error } = await supabase
    .from("users")
    .select("user_id, user_role")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error("Gagal memeriksa akun pengguna.");
  }

  if (!data) {
    throw new Error("Pengguna tidak ditemukan.");
  }

  if (data.user_role !== "pegawai") {
    throw new Error("Akun administrator tidak boleh dimodifikasi.");
  }

  return data;
}

/**
 * Membuat akun pegawai.
 */
export async function createUser(
  payload: UserFormPayload
): Promise<UserActionResult> {
  await authorizeAdminHub();

  const validation = validateUserPayload(payload, true);

  if (validation) {
    return { success: false, message: validation };
  }

  const userId = crypto.randomUUID();

  const passwordHash = await bcrypt.hash(payload.password, 12);

  // 1. Membuat akun utama.
  const { error: userError } = await supabase
    .from("users")
    .insert({
      user_id: userId,
      user_name: payload.user_name.trim(),
      user_role: "pegawai",
      user_status: payload.user_status,
    });

  if (userError) {
    console.error(userError);

    return {
      success: false,
      message: userError.code === "23505"
        ? "Username sudah digunakan."
        : "Gagal membuat akun pengguna.",
    };
  }

  // 2. Membuat detail pegawai.
  const { error: employeeError } = await supabase
    .from("user_pegawai")
    .insert({
      user_id: userId,
      user_pegawai_nip: payload.nip.trim(),
      user_pegawai_password: passwordHash,
      user_pegawai_nama_lengkap: payload.nama_lengkap.trim(),
      user_pegawai_pangkat: payload.pangkat_id,
      user_pegawai_jabatan_id: payload.jabatan_id,
      user_pegawai_golongan_id: payload.golongan_id,
    });

  if (employeeError) {
    console.error(employeeError);

    // Membersihkan akun utama apabila detail pegawai gagal.
    await supabase
      .from("users")
      .delete()
      .eq("user_id", userId)
      .eq("user_role", "pegawai");

    return {
      success: false,
      message: employeeError.code === "23505"
        ? "NIP sudah terdaftar."
        : "Gagal menyimpan data pegawai.",
    };
  }

  revalidatePath(USER_PAGE_PATH);

  return {
    success: true,
    message: "Pengguna pegawai berhasil ditambahkan.",
  };
}

/**
 * Mengubah data pegawai.
 * Password boleh dikosongkan apabila tidak ingin diubah.
 */
export async function updateUser(
  payload: UserFormPayload
): Promise<UserActionResult> {
  await authorizeAdminHub();

  if (!payload.user_id) {
    return {
      success: false,
      message: "ID pengguna tidak ditemukan.",
    };
  }

  const validation = validateUserPayload(payload, false);

  if (validation) {
    return { success: false, message: validation };
  }

  try {
    await getEditableEmployee(payload.user_id);

    // 1. Mengubah data akun utama.
    const { error: userError } = await supabase
      .from("users")
      .update({
        user_name: payload.user_name.trim(),
        user_status: payload.user_status,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", payload.user_id)
      .eq("user_role", "pegawai");

    if (userError) {
      throw userError;
    }

    // 2. Menyiapkan perubahan detail pegawai.
    const employeeUpdate: Record<string, string> = {
      user_pegawai_nip: payload.nip.trim(),
      user_pegawai_nama_lengkap: payload.nama_lengkap.trim(),
      user_pegawai_pangkat: payload.pangkat_id,
      user_pegawai_jabatan_id: payload.jabatan_id,
      user_pegawai_golongan_id: payload.golongan_id,
    };

    if (payload.password.trim()) {
      employeeUpdate.user_pegawai_password = await bcrypt.hash(
        payload.password,
        12
      );
    }

    const { error: employeeError } = await supabase
      .from("user_pegawai")
      .update(employeeUpdate)
      .eq("user_id", payload.user_id);

    if (employeeError) {
      throw employeeError;
    }

    revalidatePath(USER_PAGE_PATH);

    return {
      success: true,
      message: "Data pegawai berhasil diperbarui.",
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      message: error instanceof Error
        ? error.message
        : "Gagal memperbarui pengguna.",
    };
  }
}

/**
 * Menghapus akun pegawai.
 */
export async function deleteUser(
  userId: string
): Promise<UserActionResult> {
  await authorizeAdminHub();

  try {
    await getEditableEmployee(userId);

    const { error } = await supabase
      .from("users")
      .delete()
      .eq("user_id", userId)
      .eq("user_role", "pegawai");

    if (error) {
      throw error;
    }

    revalidatePath(USER_PAGE_PATH);

    return {
      success: true,
      message: "Pengguna berhasil dihapus.",
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      message: error instanceof Error
        ? error.message
        : "Gagal menghapus pengguna.",
    };
  }
}