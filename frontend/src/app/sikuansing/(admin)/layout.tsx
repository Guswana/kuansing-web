
import Link from "next/link";

import { requireAdminHub } from "@/lib/sikuansing/session";
import { logoutAdminHub } from "@/lib/sikuansing/logout";

// Mengizinkan route admin menunggu data runtime.
export const instant = false;

const navigation = [
  {
    label: "Dashboard",
    href: "/sikuansing/dashboard",
    icon: "▦",
  },
  {
    label: "Aplikasi",
    href: "/sikuansing/aplikasi",
    icon: "▣",
  },
  {
    label: "Pengguna",
    href: "/sikuansing/pengguna",
    icon: "♙",
  },
  {
    label: "Log Aktivitas",
    href: "/sikuansing/log-aktivitas",
    icon: "◷",
  },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdminHub();

  return (
    <div className="min-h-screen bg-[var(--bps-background)]">
      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[var(--bps-navy)] text-white">

          <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white font-bold text-[var(--bps-navy)]">
              S
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-wide">
                SIKUANSING
              </h1>
              <p className="text-xs text-blue-200">
                ADMIN HUB
              </p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-2 px-4 py-6">
            <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-blue-200">
              Menu Utama
            </p>

            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-blue-100 transition-colors hover:bg-[var(--bps-blue)] hover:text-white"
              >
                <span className="text-lg">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </nav>

          {/* User and Logout */}
          <div className="border-t border-white/10 p-4">
            <p className="text-xs text-blue-200">
              Masuk sebagai
            </p>

            <p className="mt-1 truncate text-sm font-semibold">
              {user.user_name}
            </p>

            <p className="mb-4 text-xs text-blue-200">
              Administrator Pusat
            </p>

            <form action={logoutAdminHub}>
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:border-red-600 hover:bg-red-600"
              >
                <span aria-hidden="true">↪</span>
                Logout
              </button>
            </form>
          </div>
        </aside>

        {/* Main content */}
        <div className="ml-64 flex min-h-screen min-w-0 flex-1 flex-col">

          <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-8 shadow-sm">
            <div>
              <p className="text-sm font-semibold text-[var(--bps-navy)]">
                BPS Kabupaten Kuantan Singingi
              </p>
              <p className="text-xs text-slate-500">
                Pusat Administrasi dan Pengelolaan Aplikasi
              </p>
            </div>

            <div className="rounded-lg bg-[var(--bps-background)] px-4 py-2 text-sm font-medium text-[var(--bps-navy)]">
              Admin Hub
            </div>
          </header>

          <main className="flex-1 p-6 md:p-8">
            {children}
          </main>

          <footer className="border-t border-slate-200 bg-white px-8 py-4 text-xs text-slate-500">
            © 2026 BPS Kabupaten Kuantan Singingi.
            All Rights Reserved.
          </footer>
        </div>
      </div>
    </div>
  );
}
