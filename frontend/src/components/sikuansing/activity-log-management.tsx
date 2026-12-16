"use client";

import { useMemo, useState } from "react";

import type {
  ActivityLog,
  ActivityLogData,
} from "@/types/activity-log";

interface Props {
  initialData: ActivityLogData;
}

const PAGE_SIZE = 10;

function formatDate(date: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(date));
}

function formatShortDate(date: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export default function ActivityLogManagement({
  initialData,
}: Props) {
  const [search, setSearch] = useState("");
  const [applicationFilter, setApplicationFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const logs = initialData.logs;

  const applications = useMemo(() => {
    return Array.from(
      new Set(logs.map((log) => log.application_name))
    ).sort();
  }, [logs]);

  const totalApplications = applications.length;

  const filteredLogs = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return logs.filter((log) => {
      const matchesSearch =
        !keyword ||
        log.user_name.toLowerCase().includes(keyword) ||
        log.activity.toLowerCase().includes(keyword) ||
        log.application_name.toLowerCase().includes(keyword);

      const matchesApplication =
        applicationFilter === "all" ||
        log.application_name === applicationFilter;

      const logDate = new Date(log.time_log);

      const matchesStartDate =
        !startDate ||
        logDate >= new Date(`${startDate}T00:00:00`);

      const matchesEndDate =
        !endDate ||
        logDate <= new Date(`${endDate}T23:59:59.999`);

      return (
        matchesSearch &&
        matchesApplication &&
        matchesStartDate &&
        matchesEndDate
      );
    });
  }, [
    logs,
    search,
    applicationFilter,
    startDate,
    endDate,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredLogs.length / PAGE_SIZE)
  );

  const paginatedLogs = filteredLogs.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function resetFilters() {
    setSearch("");
    setApplicationFilter("all");
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
  }

  function handleFilterChange(callback: () => void) {
    callback();
    setCurrentPage(1);
  }

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold text-[var(--bps-navy)]">
          Log Aktivitas
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Riwayat aktivitas pengguna pada seluruh aplikasi
          yang terintegrasi dengan SIKUANSING.
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatisticCard
          title="Total Aktivitas"
          value={initialData.total}
          description="Seluruh aktivitas yang tercatat"
        />

        <StatisticCard
          title="Aplikasi Terkait"
          value={totalApplications}
          description="Aplikasi dengan riwayat aktivitas"
        />
      </div>

      {/* Activity Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* Table Header */}
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5">
          <div>
            <h2 className="font-semibold text-slate-800">
              Riwayat Aktivitas
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {filteredLogs.length} aktivitas ditemukan
            </p>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="search"
              placeholder="Cari pengguna atau aktivitas..."
              value={search}
              onChange={(event) =>
                handleFilterChange(() =>
                  setSearch(event.target.value)
                )
              }
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-[var(--bps-blue)]"
            />

            <select
              value={applicationFilter}
              onChange={(event) =>
                handleFilterChange(() =>
                  setApplicationFilter(event.target.value)
                )
              }
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-[var(--bps-blue)]"
            >
              <option value="all">Semua Aplikasi</option>

              {applications.map((application) => (
                <option key={application} value={application}>
                  {application}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={startDate}
              onChange={(event) =>
                handleFilterChange(() =>
                  setStartDate(event.target.value)
                )
              }
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-[var(--bps-blue)]"
              aria-label="Tanggal mulai"
            />

            <input
              type="date"
              value={endDate}
              onChange={(event) =>
                handleFilterChange(() =>
                  setEndDate(event.target.value)
                )
              }
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-[var(--bps-blue)]"
              aria-label="Tanggal akhir"
            />
          </div>

          <div>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-[var(--bps-blue)] hover:underline"
            >
              Reset Filter
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">Waktu</th>
                <th className="px-5 py-4">Pengguna</th>
                <th className="px-5 py-4">Aplikasi</th>
                <th className="px-5 py-4">Aktivitas</th>
                <th className="px-5 py-4">ID Sesi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {paginatedLogs.map((log) => (
                <tr
                  key={log.user_session_log_id}
                  className="transition hover:bg-slate-50"
                >
                  <td className="whitespace-nowrap px-5 py-4">
                    <p className="font-medium text-slate-700">
                      {formatShortDate(log.time_log)}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(log.time_log).toLocaleTimeString(
                        "id-ID"
                      )}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-800">
                      {log.user_name}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                      {log.application_name}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {log.activity}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      title={log.user_session_id}
                      className="font-mono text-xs text-slate-400"
                    >
                      {log.user_session_id.slice(0, 8)}...
                    </span>
                  </td>
                </tr>
              ))}

              {paginatedLogs.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    Tidak ada aktivitas yang ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">
            Menampilkan{" "}
            {filteredLogs.length === 0
              ? 0
              : (currentPage - 1) * PAGE_SIZE + 1}
            {" - "}
            {Math.min(
              currentPage * PAGE_SIZE,
              filteredLogs.length
            )}{" "}
            dari {filteredLogs.length} aktivitas
          </p>

          <div className="flex items-center gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() =>
                setCurrentPage((page) => Math.max(1, page - 1))
              }
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sebelumnya
            </button>

            <span className="px-2 text-xs text-slate-600">
              {currentPage} / {totalPages}
            </span>

            <button
              disabled={currentPage >= totalPages}
              onClick={() =>
                setCurrentPage((page) =>
                  Math.min(totalPages, page + 1)
                )
              }
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Selanjutnya
            </button>
          </div>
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