
export default function PenggunaPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#19386A]">
            Manajemen Pengguna
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Kelola data pegawai dan pengaturan hak akses aplikasi.
          </p>
        </div>

        <button
          type="button"
          disabled
          className="rounded-lg bg-[#193F7A] px-5 py-2.5 text-sm font-medium text-white opacity-60"
        >
          + Tambah Pengguna
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-[#19386A]">
            Daftar Pegawai
          </h2>

          <input
            type="search"
            placeholder="Cari nama atau NIP..."
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3">Nama Pegawai</th>
                <th className="px-4 py-3">NIP</th>
                <th className="px-4 py-3">Jabatan</th>
                <th className="px-4 py-3">Golongan</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>

            <tbody>
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-12 text-center text-slate-400"
                >
                  Data pegawai akan ditampilkan setelah
                  integrasi Supabase.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
