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
    <main className="min-h-screen bg-[#F1F4F9]">
      {/* Header */}
      <header className="flex min-h-[105px] items-center justify-center bg-[#173F7A] px-4 shadow-md">
        <div className="text-center">
          <h1 className="text-xl font-bold text-white sm:text-2xl">
            Selamat Datang di Portal Aplikasi
            <br className="sm:hidden" /> BPS Kabupaten Kuantan Singingi
          </h1>

          <p className="mt-2 text-sm text-blue-100">
            Pusat Integrasi dan Akses Aplikasi
          </p>
        </div>
      </header>

      {/* Daftar Aplikasi */}
      <section className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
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
      <footer className="pb-8 pt-4 text-center text-xs text-slate-500">
        © 2026 BPS Kabupaten Kuantan Singingi. All Rights Reserved.
      </footer>
    </main>
  );
}
