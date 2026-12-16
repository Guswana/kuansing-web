"use client";

import { useMemo, useState } from "react";

import type {
  ApplicationListItem,
  ApplicationManagementData,
} from "@/types/application";

interface Props {
  initialData: ApplicationManagementData;
}

function formatDate(date: string | null) {
  if (!date) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function isSikuansing(application: ApplicationListItem) {
  return application.name.trim().toLowerCase() === "sikuansing";
}

export default function ApplicationManagement({
  initialData,
}: Props) {
  const [applications] = useState(initialData.applications);
  const [search, setSearch] = useState("");

  const totalApplications = applications.length;

  const totalUsers = applications.reduce(
    (total, app) => total + app.total_users,
    0
  );

  const totalAdmins = applications.filter(
    (app) => app.admin_name !== null
  ).length;

  const filteredApplications = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) return applications;

    return applications.filter((app) => {
      return (
        app.name.toLowerCase().includes(keyword) ||
        app.description.toLowerCase().includes(keyword) ||
        app.url.toLowerCase().includes(keyword) ||
        (app.admin_name ?? "").toLowerCase().includes(keyword)
      );
    });
  }, [applications, search]);

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold text-[var(--bps-navy)]">
          Manajemen Aplikasi
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Kelola dan pantau aplikasi yang terdaftar dalam
          ekosistem SIKUANSING.
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatisticCard
          title="Total Aplikasi"
          value={totalApplications}
          description="Seluruh aplikasi terdaftar"
        />

        <StatisticCard
          title="Total Pengguna"
          value={totalUsers}
          description="Akumulasi pengguna aktif aplikasi"
        />

        <StatisticCard
          title="Admin Aplikasi"
          value={totalAdmins}
          description="Aplikasi dengan administrator aktif"
        />
      </div>

      {/* Application Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* Table Header */}
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-800">
              Daftar Aplikasi
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {filteredApplications.length} aplikasi ditemukan
            </p>
          </div>

          <input
            type="search"
            placeholder="Cari nama aplikasi, URL, admin..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-[var(--bps-blue)] sm:max-w-sm"
          />
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">Aplikasi</th>
                <th className="px-5 py-4">URL</th>
                <th className="px-5 py-4">Admin Aplikasi</th>
                <th className="px-5 py-4 text-center">
                  Pengguna Aktif
                </th>
                <th className="px-5 py-4">Tanggal Dibuat</th>
                <th className="px-5 py-4">Terakhir Diperbarui</th>
                <th className="px-5 py-4 text-center">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredApplications.map((app) => {
                const protectedApplication = isSikuansing(app);

                return (
                  <tr
                    key={app.id}
                    className="transition hover:bg-slate-50"
                  >
                    {/* Application */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-bold text-[var(--bps-blue)]">
                          {app.name.charAt(0).toUpperCase()}
                        </div>

                        <div className="max-w-[230px]">
                          <p className="font-semibold text-slate-800">
                            {app.name}
                          </p>

                          <p
                            title={app.description}
                            className="mt-1 truncate text-xs text-slate-400"
                          >
                            {app.description || "Tidak ada deskripsi"}
                          </p>

                          {protectedApplication && (
                            <span className="mt-1 inline-block rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-medium text-purple-700">
                              Sistem Utama
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* URL */}
                    <td className="px-5 py-4">
                      <span
                        title={app.url}
                        className="block max-w-[180px] truncate text-xs text-[var(--bps-blue)]"
                      >
                        {app.url}
                      </span>
                    </td>

                    {/* Admin */}
                    <td className="px-5 py-4">
                      <span className="font-medium text-slate-700">
                        {app.admin_name ?? "-"}
                      </span>
                    </td>

                    {/* Total Users */}
                    <td className="px-5 py-4 text-center">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {app.total_users}
                      </span>
                    </td>

                    {/* Created */}
                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-600">
                      {formatDate(app.created_at)}
                    </td>

                    {/* Updated */}
                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-600">
                      {formatDate(app.updated_at)}
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4">
                      {protectedApplication ? (
                        <div className="text-center">
                          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500">
                            Dilindungi
                          </span>
                        </div>
                      ) : (
                        <div className="flex justify-center gap-2">
                          <button
                            type="button"
                            disabled
                            title="Fitur edit aplikasi belum diimplementasikan"
                            className="cursor-not-allowed rounded-md bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-400 opacity-60"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            disabled
                            title="Fitur hapus aplikasi belum diimplementasikan"
                            className="cursor-not-allowed rounded-md bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-400 opacity-60"
                          >
                            Hapus
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredApplications.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    Tidak ada aplikasi yang ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="border-t border-slate-200 px-5 py-4">
          <p className="text-xs text-slate-500">
            Menampilkan {filteredApplications.length} dari{" "}
            {totalApplications} aplikasi.
          </p>
        </div>
      </div>
    </div>
  );
}

function StatisticCard({
  title,
  value,
  description,
}: {
  title: string;
  value: number;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>

      <p className="mt-2 text-3xl font-bold text-[var(--bps-navy)]">
        {value.toLocaleString("id-ID")}
      </p>

      <p className="mt-1 text-xs text-slate-400">
        {description}
      </p>
    </div>
  );
}