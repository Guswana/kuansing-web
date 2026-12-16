"use server";

import { redirect } from "next/navigation";
import { destroyAdminHubSession } from "@/lib/sikuansing/session";

export async function logoutAdminHub() {
  try {
    await destroyAdminHubSession();
  } catch (error) {
    console.error("Logout Admin Hub gagal:", error);
    throw new Error("Gagal mengakhiri sesi Admin Hub.");
  }

  redirect("/sikuansing/login");
}
