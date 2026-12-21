import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getSicakepSession } from "@/lib/sicakep/session";
import SicakepLoginForm from "@/components/sicakep/auth/login-form";

async function LoginContent() {
  const session = await getSicakepSession();

  if (session?.mode === "admin") {
    redirect("/sicakep/admin/butir-kegiatan");
  }

  if (session?.mode === "pegawai") {
    redirect("/sicakep/buat-ckp");
  }

  return <SicakepLoginForm />;
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <p className="text-sm text-slate-500">
            Memuat halaman login...
          </p>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
