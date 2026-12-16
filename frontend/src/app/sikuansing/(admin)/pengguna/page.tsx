import UserManagement from "@/components/sikuansing/user-management";
import { getUsers } from "@/lib/sikuansing/users";

export const instant = false;
export default async function PenggunaPage() {
  const data = await getUsers();

  return <UserManagement initialData={data} />;
}