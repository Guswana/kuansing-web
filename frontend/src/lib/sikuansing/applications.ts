"use server";

import "server-only";

import { supabase } from "@/lib/supabase/server";
import { requireAdminHub } from "@/lib/sikuansing/session";

import type {
  ApplicationListItem,
  ApplicationManagementData,
} from "@/types/application";

export async function getApplications(): Promise<ApplicationManagementData> {
  await requireAdminHub();

  // 1. Mengambil daftar aplikasi.
  const applicationsResult = await supabase
    .from("applications")
    .select(`
      application_id,
      application_name,
      application_url,
      application_description,
      created_at,
      updated_at
    `)
    .order("created_at", { ascending: false });

  if (applicationsResult.error) {
    console.error(
      "Error mengambil aplikasi:",
      applicationsResult.error
    );

    throw new Error("Gagal mengambil daftar aplikasi.");
  }

  // 2. Mengambil seluruh permission aplikasi.
  // Tidak menggunakan JOIN agar tidak terjadi konflik foreign key.
  const permissionsResult = await supabase
    .from("applications_permissions")
    .select(`
      application_id,
      user_id,
      application_permission_admin,
      application_permission_access
    `);

  if (permissionsResult.error) {
    console.error(
      "Error mengambil permission:",
      permissionsResult.error
    );

    throw new Error("Gagal mengambil data hak akses aplikasi.");
  }

  const permissions = permissionsResult.data ?? [];

  // 3. Mengambil ID pengguna yang menjadi Admin Aplikasi.
  const adminUserIds = Array.from(
    new Set(
      permissions
        .filter(
          (permission) =>
            permission.application_permission_admin === "active"
        )
        .map((permission) => permission.user_id)
    )
  );

  // 4. Mengambil username Admin Aplikasi secara terpisah.
  let userMap = new Map<string, string>();

  if (adminUserIds.length > 0) {
    const usersResult = await supabase
      .from("users")
      .select("user_id, user_name")
      .in("user_id", adminUserIds);

    if (usersResult.error) {
      console.error(
        "Error mengambil username admin:",
        usersResult.error
      );

      throw new Error("Gagal mengambil informasi Admin Aplikasi.");
    }

    userMap = new Map(
      (usersResult.data ?? []).map((user) => [
        user.user_id,
        user.user_name,
      ])
    );
  }

  // 5. Menggabungkan data aplikasi, permission, dan pengguna.
  const applications: ApplicationListItem[] = (
    applicationsResult.data ?? []
  ).map((app) => {
    const appPermissions = permissions.filter(
      (permission) =>
        permission.application_id === app.application_id
    );

    const admin = appPermissions.find(
      (permission) =>
        permission.application_permission_admin === "active"
    );

    const totalUsers = appPermissions.filter(
      (permission) =>
        permission.application_permission_access === "active"
    ).length;

    return {
      id: app.application_id,
      name: app.application_name,
      description: app.application_description ?? "",
      url: app.application_url,
      source: "database",
      created_at: app.created_at,
      updated_at: app.updated_at,
      admin_name: admin
        ? userMap.get(admin.user_id) ?? null
        : null,
      total_users: totalUsers,
    };
  });

  return {
    applications,
  };
}