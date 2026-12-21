export const SICAKEP_APPLICATION_NAME = "sicakep";
export const SICAKEP_SESSION_COOKIE = "sicakep_session";
export const SICAKEP_SESSION_DURATION_SECONDS = 8 * 60 * 60;

export const SICAKEP_ADMIN_MENU = [
  { label: "Butir Kegiatan", href: "/sicakep/admin/butir-kegiatan" },
  { label: "Kegiatan", href: "/sicakep/admin/kegiatan" },
  { label: "Butir CKP", href: "/sicakep/admin/butir-ckp" },
  { label: "Dokumen Butir CKP", href: "/sicakep/admin/dokumen-butir-ckp" },
  { label: "Dokumen", href: "/sicakep/admin/dokumen" },
] as const;

export const SICAKEP_PEGAWAI_MENU = [
  { label: "Buat CKP", href: "/sicakep/buat-ckp" },
  { label: "Daftar CKP", href: "/sicakep/daftar-ckp" },
  { label: "Master Kegiatan", href: "/sicakep/master-kegiatan" },
] as const;
