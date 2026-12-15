import { Suspense } from "react";

import AppGrid from "@/components/shared/app-grid";
import { CENTRAL_APPLICATIONS } from "@/lib/applications/registry";
import { getApplications } from "@/features/applications/services/get-applications";

// Komponen yang mengambil data dari Supabase
async function DashboardContent() {
  const databaseApps = await getApplications();

  const applications = [
    ...CENTRAL_APPLICATIONS,
    ...databaseApps,
  ];

  return <AppGrid applications={applications} />;
}

// Halaman utama
export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-[#F1F5F9]">

      {/* Header */}
      <header className="relative overflow-hidden bg-gradient-to-r from-[#102F68] via-[#123B70] to-[#0878B9] px-4 py-7 text-center shadow-md">

        <div className="relative z-10">
          <h1 className="text-xl font-bold tracking-wide text-white sm:text-2xl">
            Selamat Datang di SIKUANSING
          </h1>

          <p className="mt-2 text-xs text-blue-100 sm:text-sm">
            Pusat Administrasi Aplikasi BPS Kabupaten Kuantan Singingi
          </p>
        </div>

      </header>

      {/* Dashboard */}
      <section className="mx-auto max-w-7xl px-5 py-12">

        <Suspense
          fallback={
            <div className="py-16 text-center text-sm text-slate-500">
              Memuat daftar aplikasi...
            </div>
          }
        >
          <DashboardContent />
        </Suspense>

      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-6 text-center">
        <p className="text-xs text-slate-500">
          © 2026 BPS Kabupaten Kuantan Singingi.
          All Rights Reserved.
        </p>
      </footer>

    </main>
  );
}
