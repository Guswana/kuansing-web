export type UserRole =
  | "admin_hub"
  | "admin_application"
  | "pegawai";

export type UserStatus = "active" | "non_active";

export interface UserListItem {
  user_id: string;
  user_name: string;
  user_role: UserRole;
  user_status: UserStatus;
  created_at: string;

  pegawai: {
    nip: string;
    nama_lengkap: string;
    pangkat: string;
    jabatan: string;
    golongan: string;
  } | null;
}

export interface UserMasterOption {
  id: string;
  nama: string;
}

export interface UserManagementData {
  users: UserListItem[];
  pangkat: UserMasterOption[];
  jabatan: UserMasterOption[];
  golongan: UserMasterOption[];
}

export interface UserFormPayload {
  user_id?: string;
  user_name: string;
  user_status: UserStatus;

  nip: string;
  nama_lengkap: string;
  pangkat_id: string;
  jabatan_id: string;
  golongan_id: string;

  password: string;
}

export interface UserActionResult {
  success: boolean;
  message: string;
}