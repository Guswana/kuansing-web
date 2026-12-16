import ApplicationManagement from "@/components/sikuansing/application-management";
import { getApplications } from "@/lib/sikuansing/applications";

export const instant = false;

export default async function AplikasiPage() {
  const data = await getApplications();

  return <ApplicationManagement initialData={data} />;
}