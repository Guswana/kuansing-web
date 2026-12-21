
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";

import type { Application } from "@/types/application";

interface AppCardProps {
  app: Application;
}

export default function AppCard({ app }: AppCardProps) {
  const isExternalUrl = /^https?:\/\//i.test(app.url);
  const isSikuansing = app.name.trim().toLowerCase() === "sikuansing";

  const buttonClassName =
    "group/btn mt-auto inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0878B9] via-[#0B66A8] to-[#102F68] px-5 py-2.5 text-xs font-semibold tracking-wide text-white shadow-md shadow-blue-900/15 transition-all duration-200 hover:-translate-y-0.5 hover:from-[#0A8AD4] hover:to-[#174086] hover:shadow-lg hover:shadow-blue-600/25 active:translate-y-0 active:scale-[0.98]";

  return (
    <article className="group flex min-h-[268px] flex-col items-center rounded-2xl border border-slate-200/80 border-t-4 border-t-[#0878B9] bg-white px-6 py-7 text-center shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/10">
      {/* Logo Aplikasi */}
      <div
        className={`mb-4 flex items-center justify-center overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xs transition-transform duration-300 group-hover:scale-105 ${
          isSikuansing ? "h-20 w-[124px] p-1" : "h-20 w-20 bg-slate-50/70 p-2.5"
        }`}
      >
        <Image
          src={app.icon}
          alt={`Logo ${app.name}`}
          width={isSikuansing ? 120 : 64}
          height={isSikuansing ? 80 : 64}
          unoptimized
          className={
            isSikuansing
              ? "h-full w-full rounded-xl object-cover"
              : "h-14 w-14 object-contain"
          }
        />
      </div>

      {/* Nama Aplikasi */}
      <div className="flex items-center gap-2">
        <h2 className="text-base font-bold uppercase tracking-wide text-[#123B70]">
          {app.name}
        </h2>
        {isSikuansing && (
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#0878B9] ring-1 ring-blue-200/70">
            Admin Hub
          </span>
        )}
      </div>

      {/* Deskripsi */}
      <p className="mb-5 mt-2 min-h-10 max-w-[260px] text-xs leading-relaxed text-slate-500">
        {app.description}
      </p>

      {/* Tombol Aplikasi */}
      {isExternalUrl ? (
        <a
          href={app.url}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClassName}
        >
          <span>Buka Aplikasi</span>
          <ExternalLink className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5" />
        </a>
      ) : (
        <Link href={app.url} className={buttonClassName}>
          <span>Buka Aplikasi</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5" />
        </Link>
      )}
    </article>
  );
}
