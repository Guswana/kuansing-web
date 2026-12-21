"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowLeft, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import { loginSicakep } from "@/lib/sicakep/api/auth/login/route";
import Link from "next/link";

type Mode = "pegawai" | "admin";

export default function SicakepLoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("pegawai");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const result = await loginSicakep({
        username,
        password,
        mode,
      });

      if (result.success === false) {
        throw new Error(result.error);
      }

      // Pada titik ini TypeScript sudah mengetahui
      // bahwa redirectTo pasti tersedia.
      router.replace(result.redirectTo);
      router.refresh();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat login."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 flex items-center justify-center">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-9">
        <div className="mb-7 flex flex-col items-center text-center">
          <Image src="/logo-bps.png" alt="Logo BPS" width={76} height={76} priority className="mb-4 object-contain" />
          <p className="text-xs font-bold tracking-[0.22em] text-blue-800">BADAN PUSAT STATISTIK</p>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">SICAKEP</h1>
          <p className="mt-1 text-sm text-slate-500">Sistem Informasi Capaian Kinerja Pegawai</p>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
          {(["pegawai", "admin"] as const).map((item) => (
            <button key={item} type="button" onClick={() => { setMode(item); setError(""); }}
              className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${mode === item ? "bg-white text-blue-800 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
              {item === "pegawai" ? "Pegawai" : "Admin"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Username SIKUANSING</span>
            <span className="relative block">
              <UserRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                placeholder="Masukkan username" />
            </span>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Kata sandi</span>
            <span className="relative block">
              <LockKeyhole className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "admin" ? "current-password" : "current-password"} required
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-11 text-sm outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                placeholder="Masukkan kata sandi" />
              <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>

          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}

          <button type="submit" disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#173F7A] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-900/15 transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? "Memeriksa akun..." : "Masuk ke SICAKEP"} {!loading && <ArrowRight size={17} />}
          </button>
        </form>
        
        <div className="mt-6 border-t border-slate-100 pt-5">
          <Link
            href="/"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-[#173F7A]"
          >
            <ArrowLeft size={16} />
            Kembali ke Dashboard Hub
          </Link>

          <p className="mt-4 text-center text-xs text-slate-400">
            BPS Kabupaten Kuantan Singingi
          </p>
        </div>

      </section>
    </main>
  );
}
