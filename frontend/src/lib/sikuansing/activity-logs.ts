"use server";

import "server-only";

import { supabase } from "@/lib/supabase/server";
import { requireAdminHub } from "@/lib/sikuansing/session";

import type {
  ActivityLog,
  ActivityLogData,
} from "@/types/activity-log";

export async function getActivityLogs(): Promise<ActivityLogData> {
  await requireAdminHub();

  const { data, error, count } = await supabase
    .from("session_logs")
    .select(
      `
        user_session_log_id,
        user_session_id,
        time_log,
        activity,
        user_sessions!inner (
          user_id,
          application_id,
          users (
            user_name
          ),
          applications (
            application_name
          )
        )
      `,
      { count: "exact" }
    )
    .order("time_log", { ascending: false });

  if (error) {
    console.error("Gagal mengambil log aktivitas:", error);
    throw new Error("Gagal mengambil data log aktivitas.");
  }

  const logs: ActivityLog[] = (data ?? []).map((item: any) => {
    const session = item.user_sessions;

    return {
      user_session_log_id: item.user_session_log_id,
      user_session_id: item.user_session_id,
      time_log: item.time_log,
      activity: item.activity,
      user_name: session?.users?.user_name ?? "-",
      application_name:
        session?.applications?.application_name ?? "-",
    };
  });

  return {
    logs,
    total: count ?? logs.length,
  };
}