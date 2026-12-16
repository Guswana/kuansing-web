
import LoginForm from "@/components/sikuansing/login-form";
import Link from "next/link";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F1F4F9] px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-[#173F7A]">
            SIKUANSING
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Central Administration
          </p>
        </div>

        <h2 className="mb-2 text-xl font-semibold text-slate-800">
          Login Admin Hub
        </h2>

        <p className="mb-6 text-sm text-slate-500">
          Silakan masukkan username dan password Anda.
        </p>

        {/* Login Form */}
        <LoginForm />

        {/* Back to Hub */}
        <div className="mt-6 border-t border-slate-100 pt-5 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#193F7A] transition-colors hover:text-blue-500"
          >
            <span aria-hidden="true">←</span>
            Kembali ke Portal Hub
          </Link>
        </div>
      </div>
    </main>
  );
}
