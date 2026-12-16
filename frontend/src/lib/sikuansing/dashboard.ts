import "server-only";

import { supabase } from "@/lib/supabase/server";
import { requireAdminHub } from "@/lib/sikuansing/session";

export interface DashboardSummary {
  totalApplications: number;
  totalEmployees: number;
  activeUsers: number;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  await requireAdminHub();

  const [
    applicationsResult,
    employeesResult,
    activeUsersResult,
  ] = await Promise.all([
    // Total aplikasi
    supabase
      .from("applications")
      .select("application_id", {
        count: "exact",
        head: true,
      }),

    // Total pegawai
    supabase
      .from("users")
      .select("user_id", {
        count: "exact",
        head: true,
      })
      .eq("user_role", "pegawai"),

    // Total pengguna aktif
    supabase
      .from("users")
      .select("user_id", {
        count: "exact",
        head: true,
      })
      .eq("user_status", "active"),
  ]);

  if (
    applicationsResult.error ||
    employeesResult.error ||
    activeUsersResult.error
  ) {
    console.error("Dashboard summary error:", {
      applications: applicationsResult.error,
      employees: employeesResult.error,
      activeUsers: activeUsersResult.error,
    });

    throw new Error("Gagal mengambil ringkasan dashboard.");
  }

  return {
    totalApplications: applicationsResult.count ?? 0,
    totalEmployees: employeesResult.count ?? 0,
    activeUsers: activeUsersResult.count ?? 0,
  };
}