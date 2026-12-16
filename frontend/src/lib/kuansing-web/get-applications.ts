
import { supabase } from "@/lib/supabase/server";

import type {
  Application,
  ApplicationRecord,
} from "@/types/application";

/**
 * Konfigurasi logo aplikasi.
 *
 * Tabel applications belum memiliki kolom icon,
 * sehingga logo sementara dikelola melalui frontend.
 */
const APPLICATION_ICONS: Record<string, string> = {
  SIKUANSING: "/images/logo-sikuansing.webp",
  SIJALUR: "/images/applications/sijalur.webp",
};

const DEFAULT_APPLICATION_ICON =
  "/images/applications/default.webp";

/**
 * Mengambil seluruh aplikasi dari database.
 */
export async function getApplications(): Promise<Application[]> {
  const { data, error } = await supabase
    .from("applications")
    .select(`
      application_id,
      application_name,
      application_url,
      application_description,
      created_at,
      updated_at
    `)
    .order("application_name", {
      ascending: true,
    })
    .returns<ApplicationRecord[]>();

  if (error) {
    console.error(
      "Supabase application query error:",
      error.message
    );

    throw new Error(
      "Gagal mengambil daftar aplikasi dari Supabase."
    );
  }

  return (data ?? []).map((record) => ({
    id: record.application_id,
    name: record.application_name,
    description: record.application_description ?? "",
    url: record.application_url,
    icon:
      APPLICATION_ICONS[
        record.application_name.trim().toUpperCase()
      ] ?? DEFAULT_APPLICATION_ICON,
    source: "database",
  }));
}
