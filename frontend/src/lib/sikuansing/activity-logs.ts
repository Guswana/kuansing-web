"use server";

import "server-only";

import { supabase } from "@/lib/supabase/server";
import { requireAdminHub } from "@/lib/sikuansing/session";

import type {
  ActivityLog,
  ActivityLogData,
} from "@/types/activity-log";

interface SessionRelation {
  user_id: string;
  application_id: string;
  users: { user_name: string } | { user_name: string }[] | null;
  applications:
    | { application_name: string }
    | { application_name: string }[]
    | null;
}

interface SessionLogRow {
  user_session_log_id: string;
  user_session_id: string;
  time_log: string;
  activity: string;
  user_sessions: SessionRelation | SessionRelation[] | null;
}

function pickFirst<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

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

  const rows = (data ?? []) as unknown as SessionLogRow[];
  const logs: ActivityLog[] = rows.map((item) => {
    const session = pickFirst(item.user_sessions);
    const user = pickFirst(session?.users);
    const application = pickFirst(session?.applications);

    return {
      user_session_log_id: item.user_session_log_id,
      user_session_id: item.user_session_id,
      time_log: item.time_log,
      activity: item.activity,
      user_name: user?.user_name ?? "-",
      application_name: application?.application_name ?? "-",
    };
  });

  return {
    logs,
    total: count ?? logs.length,
  };
}