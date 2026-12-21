import { Suspense } from "react";
import { requireMasterKegiatanAccess } from "@/lib/sicakep/permissions";

async function MasterKegiatanContent() {
  // Validasi hak akses koordinator subject matter,
  // Kepala BPS, dan Kepala Subbagian Umum.
  await requireMasterKegiatanAccess();

  return (
    <section>
      <p className="text-sm font-semibold text-blue-700">
        Sicakep / Pegawai
      </p>

      <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
        Master Kegiatan
      </h1>

      <p className="mt-2 text-sm text-slate-500">
        Pengelolaan kegiatan oleh koordinator subject matter,
        Kepala BPS, dan Kepala Subbagian Umum.
      </p>
    </section>
  );
}

export default function MasterKegiatanPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[300px] items-center justify-center">
          <p className="text-sm text-slate-500">
            Memuat Master Kegiatan...
          </p>
        </div>
      }
    >
      <MasterKegiatanContent />
    </Suspense>
  );
}
