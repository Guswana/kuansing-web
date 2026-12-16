
export default function LogAktivitasPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#19386A]">
          Log Aktivitas
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Pantau riwayat aktivitas pengguna dalam sistem.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-[#19386A]">
            Riwayat Aktivitas
          </h2>

          <input
            type="search"
            placeholder="Cari aktivitas..."
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Pengguna</th>
                <th className="px-4 py-3">Aktivitas</th>
                <th className="px-4 py-3">Aplikasi</th>
              </tr>
            </thead>

            <tbody>
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-12 text-center text-slate-400"
                >
                  Riwayat aktivitas akan ditampilkan
                  setelah integrasi Supabase.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
