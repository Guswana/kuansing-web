import type { ReactNode } from "react";
import { Suspense } from "react";

import { requireSicakepPegawai } from "@/lib/sicakep/session";
import { canAccessMasterKegiatan } from "@/lib/sicakep/permissions";
import { SICAKEP_PEGAWAI_MENU } from "@/lib/sicakep/constants";
import { SicakepSidebar } from "@/components/sicakep/layout/app-sidebar";

async function PegawaiLayoutContent({
  children,
}: {
  children: ReactNode;
}) {
  // Semua akses session dan database dilakukan
  // di dalam komponen yang dibungkus Suspense.
  const session = await requireSicakepPegawai();

  const canManage = await canAccessMasterKegiatan(
    session.userId
  );

  const menu = SICAKEP_PEGAWAI_MENU.filter(
    (item) =>
      item.href !== "/sicakep/master-kegiatan" ||
      canManage
  );

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <SicakepSidebar
        mode="pegawai"
        items={menu}
        userLabel={session.namaPegawai ?? session.userName}
      />

      <main className="min-w-0 flex-1 p-5 md:p-8">
        {children}
      </main>
    </div>
  );
}

export default function PegawaiLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-700" />
            <p className="mt-3 text-sm text-slate-500">
              Memuat SIC A KEP...
            </p>
          </div>
        </div>
      }
    >
      <PegawaiLayoutContent>
        {children}
      </PegawaiLayoutContent>
    </Suspense>
  );
}
