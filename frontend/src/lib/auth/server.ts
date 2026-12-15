// Kode ini mengasumsikan Laravel menyediakan endpoint /api/auth/me dengan respons yang berisi data.role.
// Kita sesuaikan dengan sistem autentikasi yang sudah kita rancang.

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const API_URL = process.env.API_URL;

export async function requireAdminHub() {
  const cookieStore = await cookies();

  const response = await fetch(`${API_URL}/api/auth/me`, {
    headers: {
      Accept: "application/json",
      Cookie: cookieStore.toString(),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    redirect("/login");
  }

  const result = await response.json();
  const user = result.data;

  if (user.role !== "admin_hub") {
    redirect("/unauthorized");
  }

  return user;
}