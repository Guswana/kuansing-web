import Image from "next/image";
import { Suspense } from "react";

import AppGrid from "@/components/kuansing-web/app-grid";
import { getApplications } from "@/lib/kuansing-web/get-applications";

async function HubApplications() {
  const applications = await getApplications();

  // SIKUANSING ditampilkan paling kiri.
  const sortedApplications = [...applications].sort((a, b) => {
    if (a.name.toLowerCase() === "sikuansing") return -1;
    if (b.name.toLowerCase() === "sikuansing") return 1;

    return a.name.localeCompare(b.name);
  });

  return <AppGrid applications={sortedApplications} />;
}

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col bg-gradient-to-b from-[#EEF4FB] via-[#F4F7FB] to-[#EBF2FA]">
      {/* Header */}
      <header className="relative overflow-hidden bg-gradient-to-r from-[#0E2B5C] via-[#15407E] to-[#0B6BA8] px-4 py-7 shadow-lg sm:py-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-sky-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl"
        />

        <div className="relative mx-auto flex max-w-5xl flex-col items-center gap-4 text-center sm:flex-row sm:justify-center sm:gap-6 sm:text-left">
          <div className="shrink-0 overflow-hidden rounded-2xl border border-white/40 bg-white p-1.5 shadow-xl shadow-slate-950/20">
            <Image
              src="/images/logo-sikuansing.jpg"
              alt="Logo SIKUANSING BPS Kabupaten Kuantan Singingi"
              width={132}
              height={88}
              priority
              className="h-[68px] w-[102px] rounded-xl object-cover sm:h-[76px] sm:w-[114px]"
            />
          </div>

          <div>
            <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-sky-100 backdrop-blur-sm">
              SIKUANSING · Portal Terpadu
            </span>
            <h1 className="mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl md:text-3xl">
              Portal Aplikasi BPS Kabupaten Kuantan Singingi
            </h1>
            <p className="mt-1.5 text-sm text-blue-100/90">
              Pusat Integrasi dan Akses Layanan Aplikasi Internal
            </p>
          </div>
        </div>
      </header>

      {/* Daftar Aplikasi */}
      <section className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8 sm:py-12">
        <Suspense
          fallback={
            <div className="flex min-h-48 items-center justify-center">
              <p className="text-sm text-slate-500">
                Memuat daftar aplikasi...
              </p>
            </div>
          }
        >
          <HubApplications />
        </Suspense>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/70 bg-white/60 py-5 text-center text-xs text-slate-500 backdrop-blur-sm">
        © 2026 BPS Kabupaten Kuantan Singingi. All Rights Reserved.
      </footer>
    </main>
  );
}
