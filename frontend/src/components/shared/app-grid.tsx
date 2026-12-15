import type { Application } from "@/types/application";

import AppCard from "./app-card";

interface AppGridProps {
  applications: Application[];
}

export default function AppGrid({
  applications,
}: AppGridProps) {
  if (applications.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <p className="text-sm text-gray-500">
          Belum ada aplikasi yang tersedia.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {applications.map((app) => (
        <AppCard key={`${app.source}-${app.id}`} app={app} />
      ))}
    </div>
  );
}