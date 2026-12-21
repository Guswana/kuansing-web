
import Image from "next/image";
import Link from "next/link";
import { LayoutGrid, LogOut, ShieldCheck } from "lucide-react";

import { requireAdminHub } from "@/lib/sikuansing/session";
import { logoutAdminHub } from "@/lib/sikuansing/logout";
import AdminNavigation from "@/components/sikuansing/admin-navigation";

// Mengizinkan route admin menunggu data runtime.
export const instant = false;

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
        <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-gradient-to-b from-[#0E2B5C] via-[#102F68] to-[#0A224B] text-white shadow-xl">
          <div className="flex h-20 items-center gap-3 border-b border-white/10 px-4">
            <Link
              href="/sikuansing/dashboard"
              className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 transition-opacity hover:opacity-95"
            >
              <div className="shrink-0 overflow-hidden rounded-xl border border-white/30 bg-white p-0.5 shadow-md shadow-slate-950/25">
                <Image
                  src="/images/logo-sikuansing.jpg"
                  alt="Logo SIKUANSING"
                  width={66}
                  height={44}
                  priority
                  className="h-10 w-[60px] rounded-lg object-cover"
                />
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-base font-extrabold tracking-wide text-white">
                  SIKUANSING
                </h1>
                <p className="text-[11px] font-medium tracking-wider text-sky-200/90">
                  ADMIN HUB
                </p>
              </div>
            </Link>
          </div>

          {/* Navigation */}
          <AdminNavigation />

          {/* User and Logout */}
          <div className="border-t border-white/10 bg-black/10 p-4">
            <div className="mb-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
              <p className="text-[11px] font-medium text-blue-200/80">
                Masuk sebagai
              </p>
              <p className="mt-0.5 truncate text-sm font-semibold text-white">
                {user.user_name}
              </p>
              <p className="text-[11px] text-sky-200/80">
                Administrator Pusat
              </p>
            </div>

            <div className="space-y-2">
              <Link
                href="/"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-blue-50 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300/40 hover:bg-white/20 hover:text-white active:translate-y-0"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Portal Aplikasi</span>
              </Link>

              <form action={logoutAdminHub}>
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-2.5 text-xs font-semibold text-red-100 transition-all duration-200 hover:-translate-y-0.5 hover:border-red-500 hover:bg-gradient-to-r hover:from-red-500 hover:to-rose-600 hover:text-white hover:shadow-lg hover:shadow-red-950/30 active:translate-y-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Logout</span>
                </button>
              </form>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <div className="ml-64 flex min-h-screen min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200/80 bg-white/90 px-8 shadow-xs backdrop-blur-md">
            <div className="flex items-center gap-3.5">
              <div className="hidden overflow-hidden rounded-xl border border-slate-200/80 bg-white p-0.5 shadow-xs sm:block">
                <Image
                  src="/images/logo-sikuansing.jpg"
                  alt="Logo BPS Kabupaten Kuantan Singingi"
                  width={54}
                  height={36}
                  className="h-8 w-12 rounded-lg object-cover"
                />
              </div>
              <div>
                <p className="text-sm font-bold text-[var(--bps-navy)]">
                  BPS Kabupaten Kuantan Singingi
                </p>
                <p className="text-xs text-slate-500">
                  Pusat Administrasi dan Pengelolaan Aplikasi
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50 hover:text-[#0878B9]"
              >
                <LayoutGrid className="h-3.5 w-3.5 text-[#0878B9]" />
                <span>Portal Hub</span>
              </Link>

              <div className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200/70 bg-blue-50/80 px-3.5 py-2 text-xs font-semibold text-[var(--bps-navy)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0878B9]" />
                <span>Admin Hub</span>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6 md:p-8">{children}</main>

          <footer className="border-t border-slate-200 bg-white px-8 py-4 text-xs text-slate-500">
            © 2026 BPS Kabupaten Kuantan Singingi. All Rights Reserved.
          </footer>
        </div>
      </div>
    </div>
  );
}
