"use server";

import { destroySicakepSession } from "@/lib/sicakep/session";

type LogoutResult =
  | {
      success: true;
      redirectTo: string;
    }
  | {
      success: false;
      error: string;
    };

export async function logoutSicakep(): Promise<LogoutResult> {
  try {
    await destroySicakepSession();

    return {
      success: true,
      redirectTo: "/sicakep/login",
    };
  } catch (error) {
    console.error("SIC A KEP Logout Error:", error);

    return {
      success: false,
      error: "Gagal keluar dari SIC A KEP.",
    };
  }
}
