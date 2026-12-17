"use server";

import "server-only";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { supabase } from "@/lib/supabase/server";
import { requireAdminHub } from "@/lib/sikuansing/session";
import type { ApplicationListItem, ApplicationManagementData } from "@/types/application";

const PAGE_PATH = "/sikuansing/aplikasi";
const DEFAULT_ADMIN_PASSWORD = "kuansing1401";

export interface ApplicationPayload {
  application_id?: string;
  application_name: string;
  application_url: string;
  application_description: string;
}

export interface ApplicationActionResult {
  success: boolean;
  message: string;
}

function adminUsername(name: string) {
  const slug = name.trim().toLowerCase()
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "");
  return `admin.${slug}`;
}

function normalizeApplicationPath(value: string): string | null {
  const path = value.trim();
  if (!path) return null;
  // URL aplikasi hanya berupa path relatif, bukan domain atau URL lengkap.
  if (/^(?:https?:)?\/\//i.test(path) || /^[a-z][a-z0-9+.-]*:/i.test(path)) return null;
  const normalized = `/${path.replace(/^\/+/, "")}`;
  if (normalized === "/" || /\s/.test(normalized)) return null;
  return normalized;
}

function validatePayload(payload: ApplicationPayload) {
  if (!payload.application_name?.trim()) return "Nama aplikasi wajib diisi.";
  if (payload.application_name.trim().toLowerCase() === "sikuansing") return "Nama SIKUANSING merupakan aplikasi sistem utama dan tidak dapat digunakan.";
  if (!normalizeApplicationPath(payload.application_url ?? "")) return "Path aplikasi tidak valid. Masukkan path seperti /nama_aplikasi.";
  return null;
}

function isProtectedName(name: string) {
  return name.trim().toLowerCase() === "sikuansing";
}

async function cleanupGeneratedAdmin(userId: string) {
  // Hapus kredensial khusus terlebih dahulu, lalu akun utamanya.
  const { error: adminError } = await supabase.from("user_admin").delete().eq("user_id", userId);
  if (adminError) throw adminError;
  const { error: userError } = await supabase.from("users").delete().eq("user_id", userId).eq("user_role", "admin_application");
  if (userError) throw userError;
}

export async function getApplications(): Promise<ApplicationManagementData> {
  await requireAdminHub();
  const [appsResult, permissionsResult, adminUsersResult] = await Promise.all([
    supabase.from("applications").select("application_id, application_name, application_url, application_description, created_at, updated_at").order("created_at", { ascending: false }),
    supabase.from("applications_permissions").select("application_id, user_id, application_permission_admin, application_permission_access"),
    supabase.from("user_admin").select("user_id"),
  ]);
  if (appsResult.error) throw new Error("Gagal mengambil daftar aplikasi.");
  if (permissionsResult.error) throw new Error("Gagal mengambil data izin aplikasi.");
  if (adminUsersResult.error) throw new Error("Gagal mengambil akun administrator aplikasi.");

  const permissions = permissionsResult.data ?? [];
  const adminIds = [...new Set(permissions.filter(p => p.application_permission_admin === "active").map(p => p.user_id))];
  const allAdminIds = [...new Set([...adminIds, ...(adminUsersResult.data ?? []).map(x => x.user_id)])];
  let userMap = new Map<string, string>();
  if (allAdminIds.length) {
    const usersResult = await supabase.from("users").select("user_id, user_name").in("user_id", allAdminIds);
    if (usersResult.error) throw new Error("Gagal mengambil informasi administrator aplikasi.");
    userMap = new Map((usersResult.data ?? []).map(u => [u.user_id, u.user_name]));
  }

  const applications: ApplicationListItem[] = (appsResult.data ?? []).map(app => {
    const appPermissions = permissions.filter(p => p.application_id === app.application_id);
    const employeeAdmin = appPermissions.find(p => p.application_permission_admin === "active");
    const generatedAdminUsername = adminUsername(app.application_name);
    const generatedAdmin = [...userMap.entries()].find(([id, username]) =>
      username === generatedAdminUsername && (adminUsersResult.data ?? []).some(a => a.user_id === id)
    );
    return {
      id: app.application_id,
      name: app.application_name,
      description: app.application_description ?? "",
      url: app.application_url,
      source: "database",
      created_at: app.created_at,
      updated_at: app.updated_at,
      admin_name: employeeAdmin ? userMap.get(employeeAdmin.user_id) ?? null : generatedAdmin?.[1] ?? null,
      total_users: appPermissions.filter(p => 
        p.application_permission_access === "active" ||
        p.application_permission_admin === "active"
      ).length,
    };
  });
  return { applications };
}

export async function createApplication(payload: ApplicationPayload): Promise<ApplicationActionResult> {
  await requireAdminHub();
  const validation = validatePayload(payload);
  if (validation) return { success: false, message: validation };

  const name = payload.application_name.trim();
  const username = adminUsername(name);
  const userId = crypto.randomUUID();
  const applicationId = crypto.randomUUID();
  const passwordHash = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 12);

  try {
    const { data: duplicate, error: duplicateError } = await supabase.from("users").select("user_id").eq("user_name", username).maybeSingle();
    if (duplicateError) throw duplicateError;
    if (duplicate) return { success: false, message: `Username administrator ${username} sudah digunakan.` };

    const { error: appError } = await supabase.from("applications").insert({
      application_id: applicationId,
      application_name: name,
      application_url: normalizeApplicationPath(payload.application_url)!,
      application_description: payload.application_description.trim() || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    if (appError) throw appError;

    const { error: userError } = await supabase.from("users").insert({
      user_id: userId, user_name: username, user_role: "admin_application", user_status: "active",
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    });
    if (userError) throw userError;

    const { error: adminError } = await supabase.from("user_admin").insert({ user_id: userId, user_admin_password: passwordHash });
    if (adminError) throw adminError;

    const { data: employees, error: employeesError } = await supabase.from("user_pegawai").select("user_id");
    if (employeesError) throw employeesError;
    const now = new Date().toISOString();
    // Permission awal seluruh pegawai: belum diberi akses maupun hak admin.
    const employeePermissionRows = (employees ?? []).map(employee => ({
      application_permission_id: crypto.randomUUID(),
      application_id: applicationId,
      user_id: employee.user_id,
      application_permission_admin: "non_active" as const,
      application_permission_access: "non_active" as const,
      updated_by: null,
      updated_at: now,
    }));

    // Admin bawaan harus langsung memiliki akses dan hak Admin Aplikasi.
    const generatedAdminPermissionRow = {
      application_permission_id: crypto.randomUUID(),
      application_id: applicationId,
      user_id: userId,
      application_permission_admin: "active" as const,
      application_permission_access: "non_active" as const,
      updated_by: null,
      updated_at: now,
    };

    const permissionRows = [generatedAdminPermissionRow, ...employeePermissionRows];

    // Insert per batch agar tetap aman jika jumlah pegawai bertambah.
    for (let i = 0; i < permissionRows.length; i += 500) {
      const { error } = await supabase.from("applications_permissions").insert(permissionRows.slice(i, i + 500));
      if (error) throw error;
    }

    revalidatePath(PAGE_PATH);
    revalidatePath("/sikuansing/pengguna");
    return { success: true, message: `Aplikasi berhasil ditambahkan. Akun admin: ${username} dengan password default ${DEFAULT_ADMIN_PASSWORD}.` };
  } catch (error) {
    console.error("createApplication:", error);
    // Kompensasi jika salah satu tahap gagal (Supabase REST tidak menyediakan transaksi lintas tabel).
    try { await supabase.from("applications_permissions").delete().eq("application_id", applicationId); } catch {}
    try { await cleanupGeneratedAdmin(userId); } catch {}
    try { await supabase.from("applications").delete().eq("application_id", applicationId); } catch {}
    return { success: false, message: error instanceof Error ? error.message : "Gagal menambahkan aplikasi." };
  }
}

export async function updateApplication(payload: ApplicationPayload): Promise<ApplicationActionResult> {
  await requireAdminHub();
  if (!payload.application_id) return { success: false, message: "ID aplikasi tidak ditemukan." };
  const validation = validatePayload(payload);
  if (validation) return { success: false, message: validation };
  try {
    const { data: current, error: currentError } = await supabase.from("applications").select("application_id, application_name").eq("application_id", payload.application_id).maybeSingle();
    if (currentError) throw currentError;
    if (!current) return { success: false, message: "Aplikasi tidak ditemukan." };
    if (isProtectedName(current.application_name)) return { success: false, message: "Aplikasi SIKUANSING dilindungi dan tidak dapat diubah." };

    const oldUsername = adminUsername(current.application_name);
    const newUsername = adminUsername(payload.application_name);
    if (oldUsername !== newUsername) {
      const { data: adminAccount, error: adminLookupError } = await supabase.from("users").select("user_id").eq("user_name", oldUsername).eq("user_role", "admin_application").maybeSingle();
      if (adminLookupError) throw adminLookupError;
      const { data: collision, error: collisionError } = await supabase.from("users").select("user_id").eq("user_name", newUsername).maybeSingle();
      if (collisionError) throw collisionError;
      if (collision && collision.user_id !== adminAccount?.user_id) return { success: false, message: `Username ${newUsername} sudah digunakan.` };
      if (adminAccount) {
        const { error } = await supabase.from("users").update({ user_name: newUsername, updated_at: new Date().toISOString() }).eq("user_id", adminAccount.user_id);
        if (error) throw error;
      }
    }
    const { error } = await supabase.from("applications").update({
      application_name: payload.application_name.trim(), application_url: normalizeApplicationPath(payload.application_url)!,
      application_description: payload.application_description.trim() || null, updated_at: new Date().toISOString(),
    }).eq("application_id", payload.application_id);
    if (error) throw error;
    revalidatePath(PAGE_PATH);
    revalidatePath("/sikuansing/pengguna");
    return { success: true, message: "Data aplikasi berhasil diperbarui." };
  } catch (error) {
    console.error("updateApplication:", error);
    return { success: false, message: error instanceof Error ? error.message : "Gagal memperbarui aplikasi." };
  }
}

export async function deleteApplication(applicationId: string): Promise<ApplicationActionResult> {
  await requireAdminHub();
  try {
    const { data: app, error: appError } = await supabase.from("applications").select("application_id, application_name").eq("application_id", applicationId).maybeSingle();
    if (appError) throw appError;
    if (!app) return { success: false, message: "Aplikasi tidak ditemukan." };
    if (isProtectedName(app.application_name)) return { success: false, message: "Aplikasi SIKUANSING tidak dapat dihapus." };

    const generatedUsername = adminUsername(app.application_name);
    const { data: generatedAdmin, error: lookupError } = await supabase.from("users").select("user_id").eq("user_name", generatedUsername).eq("user_role", "admin_application").maybeSingle();
    if (lookupError) throw lookupError;

    // Hanya hapus izin aplikasi ini; akun pegawai yang menjadi Admin Aplikasi tetap dipertahankan.
    const { error: permissionError } = await supabase.from("applications_permissions").delete().eq("application_id", applicationId);
    if (permissionError) throw permissionError;

    if (generatedAdmin) await cleanupGeneratedAdmin(generatedAdmin.user_id);

    const { error: deleteError } = await supabase.from("applications").delete().eq("application_id", applicationId);
    if (deleteError) throw deleteError;

    revalidatePath(PAGE_PATH);
    revalidatePath("/sikuansing/pengguna");
    return { success: true, message: "Aplikasi, seluruh izin terkait, dan akun admin bawaannya berhasil dihapus. Akun pegawai tidak dihapus." };
  } catch (error) {
    console.error("deleteApplication:", error);
    return { success: false, message: error instanceof Error ? error.message : "Gagal menghapus aplikasi." };
  }
}
