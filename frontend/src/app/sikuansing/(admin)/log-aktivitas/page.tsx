import { getActivityLogs } from "@/lib/sikuansing/activity-logs";
import ActivityLogManagement from "@/components/sikuansing/activity-log-management";

export const instant = false;

export default async function LogAktivitasPage() {
  const data = await getActivityLogs();

  return <ActivityLogManagement initialData={data} />;
}