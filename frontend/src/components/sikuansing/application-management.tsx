"use client";

import Image from "next/image";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Lock,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { createApplication, updateApplication, deleteApplication } from "@/lib/sikuansing/applications";
import type { ApplicationListItem, ApplicationManagementData } from "@/types/application";

interface Props { initialData: ApplicationManagementData }
type FormState = { application_id?: string; application_name: string; application_url: string; application_description: string };
const emptyForm: FormState = { application_name: "", application_url: "", application_description: "" };

function formatDate(date: string | null) {
  if (!date) return "-";
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(date));
}
function isSikuansing(application: ApplicationListItem) { return application.name.trim().toLowerCase() === "sikuansing"; }
const inputClass = "w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-800 outline-none transition-all focus:border-[#0878B9] focus:bg-white focus:ring-4 focus:ring-blue-500/10";

export default function ApplicationManagement({ initialData }: Props) {
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const applications = useMemo(
    () => initialData.applications.filter((app) => !deletedIds.includes(app.id)),
    [initialData.applications, deletedIds]
  );
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<FormState>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ApplicationListItem | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const totalApplications = applications.length;
  const totalUsers = applications.reduce((total, app) => total + app.total_users, 0);
  const totalAdmins = applications.filter(app => app.admin_name !== null).length;
  const filteredApplications = useMemo(() => {
    const keyword = search.toLowerCase().trim();
    if (!keyword) return applications;
    return applications.filter(app => app.name.toLowerCase().includes(keyword) || app.description.toLowerCase().includes(keyword) || app.url.toLowerCase().includes(keyword) || (app.admin_name ?? "").toLowerCase().includes(keyword));
  }, [applications, search]);

  function notify(type: "success" | "error", message: string) {
    setToast({ type, message });
    window.setTimeout(() => setToast(null), 4500);
  }
  function openCreate() { setForm(emptyForm); setShowForm(true); }
  function openEdit(app: ApplicationListItem) {
    setForm({ application_id: app.id, application_name: app.name, application_url: app.url, application_description: app.description });
    setShowForm(true);
  }
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const result = form.application_id
        ? await updateApplication(form)
        : await createApplication(form);

      if (!result.success) {
        notify("error", result.message);
        return;
      }

      notify("success", result.message);
      setShowForm(false);
      setForm(emptyForm);

      router.refresh();
    });
  }
  function handleDelete() {
    if (!deleteTarget) return;

    startTransition(async () => {
      const result = await deleteApplication(deleteTarget.id);

      if (!result.success) {
        notify("error", result.message);
        return;
      }

      setDeletedIds((current) => [...current, deleteTarget.id]);

      setDeleteTarget(null);
      notify("success", result.message);

      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {toast && <div className={`fixed right-5 top-5 z-[120] max-w-md rounded-2xl border bg-white px-5 py-4 text-sm font-medium shadow-xl ${toast.type === "success" ? "border-emerald-200 text-emerald-700" : "border-red-200 text-red-700"}`}>{toast.message}</div>}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--bps-navy)]">Manajemen Aplikasi</h1>
          <p className="mt-1 text-sm text-slate-500">Kelola dan pantau aplikasi yang terdaftar dalam ekosistem SIKUANSING.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0878B9] to-[#102F68] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-900/15 transition-all duration-200 hover:-translate-y-0.5 hover:from-[#0A88D1] hover:to-[#174086] hover:shadow-lg hover:shadow-blue-600/25 active:translate-y-0 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Aplikasi</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatisticCard title="Total Aplikasi" value={totalApplications} description="Seluruh aplikasi terdaftar" />
        <StatisticCard title="Total Pengguna" value={totalUsers} description="Akumulasi pengguna aktif aplikasi" />
        <StatisticCard title="Admin Aplikasi" value={totalAdmins} description="Aplikasi dengan administrator terdaftar" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="flex flex-col gap-4 border-b border-slate-200/80 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-800">Daftar Aplikasi</h2>
            <p className="mt-1 text-xs text-slate-500">{filteredApplications.length} aplikasi ditemukan</p>
          </div>
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Cari nama aplikasi, URL, admin..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#0878B9] focus:ring-4 focus:ring-blue-500/10"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4">Aplikasi</th>
                <th className="px-5 py-4">URL</th>
                <th className="px-5 py-4">Admin Aplikasi</th>
                <th className="px-5 py-4 text-center">Pengguna Aktif</th>
                <th className="px-5 py-4">Tanggal Dibuat</th>
                <th className="px-5 py-4">Terakhir Diperbarui</th>
                <th className="px-5 py-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredApplications.map(app => {
                const protectedApp = isSikuansing(app);
                const isSijalur = app.name.trim().toLowerCase() === "sijalur";
                return <tr key={app.id} className="transition hover:bg-slate-50/80">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {protectedApp ? (
                        <div className="h-10 w-[60px] shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-white p-0.5 shadow-xs">
                          <Image
                            src="/images/logo-sikuansing.jpg"
                            alt="Logo SIKUANSING"
                            width={60}
                            height={40}
                            className="h-full w-full rounded-lg object-cover"
                          />
                        </div>
                      ) : isSijalur ? (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50 p-1">
                          <Image
                            src="/images/applications/sijalur.webp"
                            alt="Logo SIJALUR"
                            width={36}
                            height={36}
                            unoptimized
                            className="h-8 w-8 object-contain"
                          />
                        </div>
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-[var(--bps-blue)] ring-1 ring-blue-200/60">
                          {app.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="max-w-[230px]">
                        <p className="font-semibold text-slate-800">{app.name}</p>
                        <p title={app.description} className="mt-0.5 truncate text-xs text-slate-400">{app.description || "Tidak ada deskripsi"}</p>
                        {protectedApp && <span className="mt-1 inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#0878B9] ring-1 ring-blue-200/70">Sistem Utama</span>}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4"><span title={app.url} className="inline-block max-w-[180px] truncate rounded-lg bg-slate-50 px-2.5 py-1 font-mono text-xs text-[#0878B9] ring-1 ring-slate-200/70">{app.url}</span></td>
                  <td className="px-5 py-4"><span className="font-medium text-slate-700">{app.admin_name ?? "-"}</span></td>
                  <td className="px-5 py-4 text-center"><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-200/60">{app.total_users}</span></td>
                  <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-600">{formatDate(app.created_at)}</td>
                  <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-600">{formatDate(app.updated_at)}</td>
                  <td className="px-5 py-4">
                    {protectedApp ? (
                      <div className="text-center">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                          <Lock className="h-3 w-3" />
                          Dilindungi
                        </span>
                      </div>
                    ) : (
                      <div className="flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(app)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200/80 bg-blue-50/80 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-100 hover:shadow-xs active:translate-y-0"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(app)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200/80 bg-red-50/80 px-3 py-1.5 text-xs font-semibold text-red-600 transition-all duration-150 hover:-translate-y-0.5 hover:border-red-300 hover:bg-red-100 hover:shadow-xs active:translate-y-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>;
              })}
              {filteredApplications.length === 0 && <tr><td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500">Tidak ada aplikasi yang ditemukan.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-200/80 px-5 py-4"><p className="text-xs text-slate-500">Menampilkan {filteredApplications.length} dari {totalApplications} aplikasi.</p></div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="my-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[var(--bps-navy)]">{form.application_id ? "Edit Aplikasi" : "Tambah Aplikasi"}</h2>
                <p className="mt-1 text-xs text-slate-500">{form.application_id ? "Perbarui informasi aplikasi." : "Akun admin bawaan akan dibuat otomatis dengan password default."}</p>
              </div>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setShowForm(false)}
                aria-label="Tutup modal"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">Nama Aplikasi</span><input required maxLength={150} value={form.application_name} onChange={e => setForm({ ...form, application_name: e.target.value })} className={inputClass} placeholder="Contoh: SiJalur" /></label>
              <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">Path Aplikasi</span><input required type="text" maxLength={255} value={form.application_url} onChange={e => setForm({ ...form, application_url: e.target.value })} className={inputClass} placeholder="/nama_aplikasi" /><span className="mt-1 block text-xs text-slate-500">Masukkan path saja, tanpa domain. Contoh: /sijalur</span></label>
              <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">Deskripsi</span><textarea rows={3} value={form.application_description} onChange={e => setForm({ ...form, application_description: e.target.value })} className={inputClass} placeholder="Deskripsi singkat aplikasi" /></label>
              {!form.application_id && <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs leading-relaxed text-amber-800">Akun admin: <strong>admin.[nama-aplikasi]</strong><br />Password awal: <strong>kuansing1401</strong><br />Semua akun pegawai akan memperoleh baris izin awal dalam keadaan nonaktif.</div>}
              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0878B9] to-[#102F68] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-900/15 transition-all hover:-translate-y-0.5 hover:from-[#0A88D1] hover:to-[#174086] hover:shadow-lg disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  <span>{isPending ? "Menyimpan..." : "Simpan Aplikasi"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[115] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-800">Hapus Aplikasi?</h2>
            <p className="mt-2 text-sm text-slate-600">Anda akan menghapus <strong>{deleteTarget.name}</strong>, seluruh baris izin aplikasi terkait, dan akun admin bawaan aplikasi. Akun pegawai yang memiliki hak Admin Aplikasi tidak akan dihapus.</p>
            <p className="mt-3 rounded-xl border border-red-200/70 bg-red-50 p-3 text-xs text-red-700">Tindakan ini tidak dapat dibatalkan.</p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-red-600/20 transition-all hover:-translate-y-0.5 hover:from-red-500 hover:to-rose-500 hover:shadow-lg disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                <span>{isPending ? "Menghapus..." : "Ya, Hapus"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatisticCard({ title, value, description }: { title: string; value: number; description: string }) {
  return <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"><p className="text-sm font-medium text-slate-500">{title}</p><p className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--bps-navy)]">{value.toLocaleString("id-ID")}</p><p className="mt-1 text-xs text-slate-400">{description}</p></div>;
}
