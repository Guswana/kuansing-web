"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AppWindow,
  ChevronRight,
  History,
  LayoutDashboard,
  Users,
} from "lucide-react";

const navigation = [
  {
    label: "Dashboard",
    href: "/sikuansing/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Aplikasi",
    href: "/sikuansing/aplikasi",
    icon: AppWindow,
  },
  {
    label: "Pengguna",
    href: "/sikuansing/pengguna",
    icon: Users,
  },
  {
    label: "Log Aktivitas",
    href: "/sikuansing/log-aktivitas",
    icon: History,
  },
];

export default function AdminNavigation() {
  const pathname = usePathname();

  return (
    <nav className="flex-1 space-y-1.5 px-3.5 py-5">
      <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-widest text-sky-200/75">
        Menu Utama
      </p>

      {navigation.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href ||
          pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`group relative flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
              isActive
                ? "bg-white text-[var(--bps-navy)] shadow-lg shadow-slate-950/20"
                : "text-blue-100/90 hover:translate-x-0.5 hover:bg-white/10 hover:text-white"
            }`}
          >
            {isActive && (
              <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-gradient-to-b from-[#0878B9] to-emerald-500" />
            )}

            <span className="flex items-center gap-3">
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  isActive
                    ? "bg-blue-50 text-[#0878B9]"
                    : "bg-white/5 text-sky-200/90 group-hover:bg-white/15 group-hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className={isActive ? "font-semibold" : ""}>
                {item.label}
              </span>
            </span>

            {isActive && (
              <ChevronRight className="h-4 w-4 text-[#0878B9]" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}