export interface ActivityLog {
  user_session_log_id: string;
  user_session_id: string;
  time_log: string;
  activity: string;

  user_name: string;
  application_name: string;
}

export interface ActivityLogData {
  logs: ActivityLog[];
  total: number;
}