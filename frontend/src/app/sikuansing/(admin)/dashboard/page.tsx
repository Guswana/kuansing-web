import { getDashboardSummary } from "@/lib/sikuansing/dashboard";

export const instant = false;

export default async function DashboardPage() {
  const summary = await getDashboardSummary();

  const stats = [
    {
      label: "Total Aplikasi",
      value: summary.totalApplications,
      description: "Aplikasi terdaftar dalam sistem",
      icon: "▦",
    },
    {
      label: "Total Pegawai",
      value: summary.totalEmployees,
      description: "Akun dengan role pegawai",
      icon: "♙",
    },
    {
      label: "Pengguna Aktif",
      value: summary.activeUsers,
      description: "Akun dengan status aktif",
      icon: "✓",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold text-[#19386A]">
          Dashboard
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Selamat datang di pusat administrasi SIKUANSING.
        </p>
      </div>

      {/* Statistics */}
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
              {item.value.toLocaleString("id-ID")}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {item.description}
            </p>
          </div>
        ))}
      </div>

      {/* System Summary */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-[#19386A]">
          Ringkasan Sistem
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Pusat administrasi untuk mengelola aplikasi,
          pengguna pegawai, hak akses, dan aktivitas sistem
          BPS Kabupaten Kuantan Singingi.
        </p>

        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-400">
              Aplikasi Terdaftar
            </p>
            <p className="mt-1 font-semibold text-[#19386A]">
              {summary.totalApplications.toLocaleString("id-ID")} aplikasi
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-400">
              Akun Pegawai
            </p>
            <p className="mt-1 font-semibold text-[#19386A]">
              {summary.totalEmployees.toLocaleString("id-ID")} pegawai
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-400">
              Akun Aktif
            </p>
            <p className="mt-1 font-semibold text-[#19386A]">
              {summary.activeUsers.toLocaleString("id-ID")} pengguna
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}