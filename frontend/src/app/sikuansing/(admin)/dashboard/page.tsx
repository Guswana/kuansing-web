
const stats = [
  {
    label: "Total Aplikasi",
    value: "2",
    description: "Aplikasi terdaftar",
    icon: "▦",
  },
  {
    label: "Total Pegawai",
    value: "100",
    description: "Pegawai terdaftar",
    icon: "♙",
  },
  {
    label: "Aplikasi Aktif",
    value: "2",
    description: "Aplikasi beroperasi",
    icon: "✓",
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#19386A]">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Selamat datang di pusat administrasi SIKUANSING.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="text-2xl text-[#2784C7]">
              {item.icon}
            </div>

            <p className="mt-4 text-sm text-slate-500">
              {item.label}
            </p>

            <p className="mt-1 text-3xl font-bold text-[#19386A]">
              {item.value}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {item.description}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-[#19386A]">
          Ringkasan Sistem
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Pusat administrasi untuk mengelola aplikasi,
          pengguna pegawai, hak akses, dan aktivitas sistem
          BPS Kabupaten Kuantan Singingi.
        </p>
      </section>
    </div>
  );
}
