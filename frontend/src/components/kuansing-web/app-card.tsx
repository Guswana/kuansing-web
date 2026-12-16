
import Image from "next/image";
import Link from "next/link";

import type { Application } from "@/types/application";

interface AppCardProps {
  app: Application;
}

export default function AppCard({ app }: AppCardProps) {
  const isExternalUrl = /^https?:\/\//i.test(app.url);

  return (
    <article className="group flex min-h-[225px] flex-col items-center rounded-xl border border-slate-200 border-t-4 border-t-[#0878B9] bg-white px-5 py-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">

      {/* Logo Aplikasi */}
      <div className="mb-3 flex h-14 w-14 items-center justify-center">
        <Image
          src={app.icon}
          alt={`Logo ${app.name}`}
          width={56}
          height={56}
          unoptimized
          className="h-14 w-14 object-contain"
        />
      </div>

      {/* Nama Aplikasi */}
      <h2 className="text-base font-bold uppercase tracking-wide text-[#123B70]">
        {app.name}
      </h2>

      {/* Deskripsi */}
      <p className="mt-2 min-h-10 max-w-[250px] text-xs leading-relaxed text-slate-500">
        {app.description}
      </p>

      {/* Tombol Aplikasi */}
      {isExternalUrl ? (
        <a
          href={app.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center justify-center rounded-md bg-[#0878B9] px-6 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#075F96]"
        >
          Buka Aplikasi
        </a>
      ) : (
        <Link
          href={app.url}
          className="mt-4 inline-flex items-center justify-center rounded-md bg-[#0878B9] px-6 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#075F96]"
        >
          Buka Aplikasi
        </Link>
      )}

    </article>
  );
}
