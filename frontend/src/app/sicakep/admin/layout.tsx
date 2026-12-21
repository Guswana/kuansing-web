import type { ReactNode } from "react";
import { Suspense } from "react";

import { requireSicakepAdmin } from "@/lib/sicakep/session";
import { SICAKEP_ADMIN_MENU } from "@/lib/sicakep/constants";
import { SicakepSidebar } from "@/components/sicakep/layout/app-sidebar";

async function AdminLayoutContent({
  children,
}: {
  children: ReactNode;
}) {
  const session = await requireSicakepAdmin();

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <SicakepSidebar
        mode="admin"
        items={SICAKEP_ADMIN_MENU}
        userLabel={session.namaPegawai ?? session.userName}
      />

      <main className="min-w-0 flex-1 p-5 md:p-8">
        {children}
      </main>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <p className="text-sm text-slate-500">
            Memuat Admin SIC A KEP...
          </p>
        </div>
      }
    >
      <AdminLayoutContent>
        {children}
      </AdminLayoutContent>
    </Suspense>
  );
}
