
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import LoginForm from "@/components/sikuansing/login-form";

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#EAF2FC] via-[#F4F7FB] to-[#E6F4F1] px-4 py-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl"
      />

      <div className="relative w-full max-w-md rounded-3xl border border-white/80 bg-white/95 p-8 shadow-2xl shadow-blue-950/10 backdrop-blur-md">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-md shadow-blue-900/10">
            <Image
              src="/images/logo-sikuansing.jpg"
              alt="Logo SIKUANSING BPS Kabupaten Kuantan Singingi"
              width={180}
              height={120}
              priority
              className="h-[104px] w-[156px] rounded-xl object-cover"
            />
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-[#102F68]">
            SIKUANSING
          </h1>
          <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0878B9]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Central Administration · Admin Hub
          </p>
        </div>

        <div className="mb-6 border-t border-slate-100 pt-5">
          <h2 className="text-lg font-bold text-slate-800">
            Masuk ke Dashboard Admin
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Silakan masukkan username dan password akun Admin Hub Anda.
          </p>
        </div>

        {/* Login Form */}
        <LoginForm />

        {/* Back to Hub */}
        <div className="mt-6 border-t border-slate-100 pt-5 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2 text-xs font-semibold text-[#102F68] transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50 hover:text-[#0878B9] hover:shadow-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Portal Hub
          </Link>
        </div>
      </div>
    </main>
  );
}
