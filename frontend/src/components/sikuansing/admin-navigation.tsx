"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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

export default function AdminNavigation() {
  const pathname = usePathname();

  return (
    <nav className="flex-1 space-y-2 px-4 py-6">
      <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-blue-200">
        Menu Utama
      </p>

      {navigation.map((item) => {
        const isActive =
          pathname === item.href ||
          pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`
              relative flex items-center gap-3 rounded-lg px-4 py-3
              text-sm font-medium transition-all duration-200
              ${
                isActive
                  ? "bg-white text-[var(--bps-navy)] shadow-md"
                  : "text-blue-100 hover:bg-[var(--bps-blue)] hover:text-white"
              }
            `}
          >
            {isActive && (
              <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-sky-500" />
            )}

            <span
              className={`text-lg ${
                isActive ? "text-[var(--bps-blue)]" : ""
              }`}
            >
              {item.icon}
            </span>

            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}