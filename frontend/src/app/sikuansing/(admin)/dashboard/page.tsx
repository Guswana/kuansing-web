import Image from "next/image";
import Link from "next/link";
import {
  AppWindow,
  ArrowRight,
  CheckCircle2,
  History,
  LayoutGrid,
  Users,
} from "lucide-react";

import { getDashboardSummary } from "@/lib/sikuansing/dashboard";

export const instant = false;

export default async function DashboardPage() {
  const summary = await getDashboardSummary();

  const stats = [
    {
      label: "Total Aplikasi",
      value: summary.totalApplications,
      description: "Aplikasi terdaftar dalam sistem",
      icon: AppWindow,
      iconClass: "bg-blue-50 text-[#0878B9] ring-blue-200/70",
    },
    {
      label: "Total Pegawai",
      value: summary.totalEmployees,
      description: "Akun dengan role pegawai",
      icon: Users,
      iconClass: "bg-emerald-50 text-emerald-600 ring-emerald-200/70",
    },
    {
      label: "Pengguna Aktif",
      value: summary.activeUsers,
      description: "Akun dengan status aktif",
      icon: CheckCircle2,
      iconClass: "bg-amber-50 text-amber-600 ring-amber-200/70",
    },
  ];

  const quickLinks = [
    {
      label: "Kelola Aplikasi",
      href: "/sikuansing/aplikasi",
      icon: AppWindow,
      className:
        "bg-gradient-to-r from-[#0878B9] to-[#102F68] text-white shadow-md shadow-blue-900/15 hover:from-[#0A88D1] hover:to-[#174086] hover:shadow-lg",
    },
    {
      label: "Kelola Pengguna",
      href: "/sikuansing/pengguna",
      icon: Users,
      className:
        "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100/80",
    },
    {
      label: "Log Aktivitas",
      href: "/sikuansing/log-aktivitas",
      icon: History,
      className:
        "border border-blue-200 bg-blue-50 text-[#0878B9] hover:border-blue-300 hover:bg-blue-100/80",
    },
    {
      label: "Buka Portal Hub",
      href: "/",
      icon: LayoutGrid,
      className:
        "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-gradient-to-r from-white via-white to-blue-50/70 p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#102F68]">
            Dashboard SIKUANSING
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Selamat datang di pusat administrasi ekosistem aplikasi BPS Kabupaten Kuantan Singingi.
          </p>
        </div>

        <div className="shrink-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-1 shadow-xs">
          <Image
            src="/images/logo-sikuansing.jpg"
            alt="Logo SIKUANSING"
            width={108}
            height={72}
            className="h-14 w-[84px] rounded-xl object-cover"
          />
        </div>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div
                className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${item.iconClass}`}
              >
                <Icon className="h-5 w-5" />
              </div>

              <p className="mt-4 text-sm font-medium text-slate-500">
                {item.label}
              </p>

              <p className="mt-1 text-3xl font-extrabold tracking-tight text-[#102F68]">
                {item.value.toLocaleString("id-ID")}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* System Summary + Quick Actions */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-[#102F68]">
          Ringkasan Sistem &amp; Akses Cepat
        </h2>

        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
          Pusat administrasi untuk mengelola aplikasi, pengguna pegawai, hak
          akses aplikasi, dan riwayat aktivitas sistem BPS Kabupaten Kuantan Singingi.
        </p>

        <div className="mt-5 flex flex-wrap gap-2.5">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 ${item.className}`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                <ArrowRight className="h-3.5 w-3.5 opacity-75 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            );
          })}
        </div>

        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50/80 p-3.5">
            <p className="text-xs font-medium text-slate-400">
              Aplikasi Terdaftar
            </p>
            <p className="mt-1 text-base font-bold text-[#102F68]">
              {summary.totalApplications.toLocaleString("id-ID")} aplikasi
            </p>
          </div>

          <div className="rounded-xl bg-slate-50/80 p-3.5">
            <p className="text-xs font-medium text-slate-400">
              Akun Pegawai
            </p>
            <p className="mt-1 text-base font-bold text-[#102F68]">
              {summary.totalEmployees.toLocaleString("id-ID")} pegawai
            </p>
          </div>

          <div className="rounded-xl bg-slate-50/80 p-3.5">
            <p className="text-xs font-medium text-slate-400">
              Akun Aktif
            </p>
            <p className="mt-1 text-base font-bold text-[#102F68]">
              {summary.activeUsers.toLocaleString("id-ID")} pengguna
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}