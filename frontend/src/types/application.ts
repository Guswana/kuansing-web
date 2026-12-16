// tipe ini bertujuan membuat semua aplikasi mempunyai format informasi yang seragam meskipun sumber datanya berbeda


/**
 * Struktur asli tabel applications di Supabase.
 */
export interface ApplicationRecord {
  application_id: string;
  application_name: string;
  application_url: string;
  application_description: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Sumber data aplikasi.
 */
export type ApplicationSource = "central" | "database";

/**
 * Model aplikasi untuk kebutuhan frontend.
 */
export interface Application {
  id: string;
  name: string;
  description: string;
  url: string;
  icon: string;
  source: ApplicationSource;
}

export interface ApplicationListItem {
  id: string;
  name: string;
  description: string;
  url: string;
  icon?: string;
  source: "database" | "central";

  created_at: string | null;
  updated_at: string | null;

  admin_name: string | null;
  total_users: number;
}

export interface ApplicationManagementData {
  applications: ApplicationListItem[];
}