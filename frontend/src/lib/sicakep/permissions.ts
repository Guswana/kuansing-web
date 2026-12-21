import "server-only";

import { supabase } from "@/lib/supabase/server";
import { requireSicakepPegawai } from "@/lib/sicakep/session";

const HEAD_JABATAN = new Set(["kepala bps", "kepala subbagian umum"]);
const normalize = (value: string) => value.trim().toLocaleLowerCase("id-ID").replace(/\\s+/g, " ");

export async function canAccessMasterKegiatan(userId: string): Promise<boolean> {
  const { data: coordinator, error: coordinatorError } = await supabase
    .from("user_subject_matter")
    .select("user_subject_matter_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (coordinatorError) {
    console.error("Gagal memeriksa koordinator subject matter:", coordinatorError);
    return false;
  }
  if (coordinator) return true;

  const { data: pegawai, error: pegawaiError } = await supabase
    .from("user_pegawai")
    .select("user_pegawai_jabatan_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (pegawaiError || !pegawai?.user_pegawai_jabatan_id) return false;

  const { data: jabatan, error: jabatanError } = await supabase
    .from("user_pegawai_jabatan")
    .select("user_pegawai_jabatan_nama")
    .eq("user_pegawai_jabatan_id", pegawai.user_pegawai_jabatan_id)
    .maybeSingle();

  if (jabatanError || !jabatan?.user_pegawai_jabatan_nama) return false;
  return HEAD_JABATAN.has(normalize(jabatan.user_pegawai_jabatan_nama));
}

export async function requireMasterKegiatanAccess() {
  const session = await requireSicakepPegawai();
  if (!(await canAccessMasterKegiatan(session.userId))) {
    const { notFound } = await import("next/navigation");
    notFound();
  }
  return session;
}
