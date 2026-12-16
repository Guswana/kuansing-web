"use client";

import { useActionState } from "react";
import { loginAdminHub } from "@/lib/sikuansing/login";

export default function LoginForm() {
  const [state, formAction, isPending] = useActionState(
    loginAdminHub,
    {}
  );

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label
          htmlFor="username"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Username
        </label>

        <input
          id="username"
          name="username"
          type="text"
          required
          autoComplete="username"
          placeholder="Masukkan username"
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#173F7A] focus:ring-2 focus:ring-blue-100"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Password
        </label>

        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="Masukkan password"
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#173F7A] focus:ring-2 focus:ring-blue-100"
        />
      </div>

      {state.error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {state.error}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-[#173F7A] px-4 py-3 font-semibold text-white transition hover:bg-[#102F5C] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Memproses..." : "Masuk"}
      </button>
    </form>
  );
}
