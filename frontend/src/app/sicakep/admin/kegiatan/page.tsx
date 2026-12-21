export default function Page() {
  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-blue-700">ADMIN SIC A KEP</p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900">Master Kegiatan</h1>
        <p className="mt-2 text-sm text-slate-500">Kelola uraian kegiatan, butir kegiatan, subject matter, dan satuan.</p>
      </div>
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <h2 className="font-bold text-slate-800">Modul siap dikembangkan</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">Fondasi autentikasi dan pembatasan akses sudah tersedia. Tahap berikutnya adalah implementasi tabel, pencarian, formulir tambah/edit, dan penghapusan dengan pemeriksaan relasi.</p>
      </div>
    </section>
  );
}
