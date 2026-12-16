"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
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
const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export default function ApplicationManagement({ initialData }: Props) {
  const [applications, setApplications] = useState(initialData.applications);
  useEffect(() => {
    setApplications(initialData.applications);
  }, [initialData.applications]);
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

      setApplications((current) =>
        current.filter((app) => app.id !== deleteTarget.id)
      );

      setDeleteTarget(null);
      notify("success", result.message);

      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {toast && <div className={`fixed right-5 top-5 z-[120] max-w-md rounded-xl border bg-white px-5 py-4 text-sm shadow-xl ${toast.type === "success" ? "border-green-200 text-green-700" : "border-red-200 text-red-700"}`}>{toast.message}</div>}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div><h1 className="text-2xl font-bold text-[var(--bps-navy)]">Manajemen Aplikasi</h1><p className="mt-1 text-sm text-slate-500">Kelola dan pantau aplikasi yang terdaftar dalam ekosistem SIKUANSING.</p></div>
        <button type="button" onClick={openCreate} className="rounded-lg bg-[var(--bps-blue)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--bps-navy)]">+ Tambah Aplikasi</button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatisticCard title="Total Aplikasi" value={totalApplications} description="Seluruh aplikasi terdaftar" />
        <StatisticCard title="Total Pengguna" value={totalUsers} description="Akumulasi pengguna aktif aplikasi" />
        <StatisticCard title="Admin Aplikasi" value={totalAdmins} description="Aplikasi dengan administrator terdaftar" />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="font-semibold text-slate-800">Daftar Aplikasi</h2><p className="mt-1 text-xs text-slate-500">{filteredApplications.length} aplikasi ditemukan</p></div>
          <input type="search" placeholder="Cari nama aplikasi, URL, admin..." value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-[var(--bps-blue)] sm:max-w-sm" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-4">Aplikasi</th><th className="px-5 py-4">URL</th><th className="px-5 py-4">Admin Aplikasi</th><th className="px-5 py-4 text-center">Pengguna Aktif</th><th className="px-5 py-4">Tanggal Dibuat</th><th className="px-5 py-4">Terakhir Diperbarui</th><th className="px-5 py-4 text-center">Aksi</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {filteredApplications.map(app => {
                const protectedApp = isSikuansing(app);
                return <tr key={app.id} className="transition hover:bg-slate-50">
                  <td className="px-5 py-4"><div className="flex items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-bold text-[var(--bps-blue)]">{app.name.charAt(0).toUpperCase()}</div><div className="max-w-[230px]"><p className="font-semibold text-slate-800">{app.name}</p><p title={app.description} className="mt-1 truncate text-xs text-slate-400">{app.description || "Tidak ada deskripsi"}</p>{protectedApp && <span className="mt-1 inline-block rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-medium text-purple-700">Sistem Utama</span>}</div></div></td>
                  <td className="px-5 py-4"><span title={app.url} className="block max-w-[180px] truncate text-xs text-[var(--bps-blue)]">{app.url}</span></td>
                  <td className="px-5 py-4"><span className="font-medium text-slate-700">{app.admin_name ?? "-"}</span></td>
                  <td className="px-5 py-4 text-center"><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{app.total_users}</span></td>
                  <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-600">{formatDate(app.created_at)}</td><td className="whitespace-nowrap px-5 py-4 text-xs text-slate-600">{formatDate(app.updated_at)}</td>
                  <td className="px-5 py-4">{protectedApp ? <div className="text-center"><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500">Dilindungi</span></div> : <div className="flex justify-center gap-2"><button type="button" onClick={() => openEdit(app)} className="rounded-md bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100">Edit</button><button type="button" onClick={() => setDeleteTarget(app)} className="rounded-md bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100">Hapus</button></div>}</td>
                </tr>;
              })}
              {filteredApplications.length === 0 && <tr><td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500">Tidak ada aplikasi yang ditemukan.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-200 px-5 py-4"><p className="text-xs text-slate-500">Menampilkan {filteredApplications.length} dari {totalApplications} aplikasi.</p></div>
      </div>

      {showForm && <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"><div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl">
        <div className="border-b border-slate-200 px-6 py-5"><h2 className="text-lg font-bold text-[var(--bps-navy)]">{form.application_id ? "Edit Aplikasi" : "Tambah Aplikasi"}</h2><p className="mt-1 text-xs text-slate-500">{form.application_id ? "Perbarui informasi aplikasi." : "Akun admin bawaan akan dibuat otomatis dengan password default."}</p></div>
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">Nama Aplikasi</span><input required maxLength={150} value={form.application_name} onChange={e => setForm({ ...form, application_name: e.target.value })} className={inputClass} placeholder="Contoh: SiJalur" /></label>
          <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">Path Aplikasi</span><input required type="text" maxLength={255} value={form.application_url} onChange={e => setForm({ ...form, application_url: e.target.value })} className={inputClass} placeholder="/nama_aplikasi" /><span className="mt-1 block text-xs text-slate-500">Masukkan path saja, tanpa domain. Contoh: /sijalur</span></label>
          <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">Deskripsi</span><textarea rows={3} value={form.application_description} onChange={e => setForm({ ...form, application_description: e.target.value })} className={inputClass} placeholder="Deskripsi singkat aplikasi" /></label>
          {!form.application_id && <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">Akun admin: <strong>admin.[nama-aplikasi]</strong><br />Password awal: <strong>kuansing1401</strong><br />Semua akun pegawai akan memperoleh baris izin awal dalam keadaan nonaktif.</div>}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4"><button type="button" disabled={isPending} onClick={() => setShowForm(false)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600">Batal</button><button type="submit" disabled={isPending} className="rounded-lg bg-[var(--bps-blue)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{isPending ? "Menyimpan..." : "Simpan Aplikasi"}</button></div>
        </form>
      </div></div>}

      {deleteTarget && <div className="fixed inset-0 z-[115] flex items-center justify-center bg-slate-950/50 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-lg font-bold text-slate-800">Hapus Aplikasi?</h2><p className="mt-2 text-sm text-slate-600">Anda akan menghapus <strong>{deleteTarget.name}</strong>, seluruh baris izin aplikasi terkait, dan akun admin bawaan aplikasi. Akun pegawai yang memiliki hak Admin Aplikasi tidak akan dihapus.</p><p className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">Tindakan ini tidak dapat dibatalkan.</p><div className="mt-6 flex justify-end gap-3"><button type="button" disabled={isPending} onClick={() => setDeleteTarget(null)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600">Batal</button><button type="button" disabled={isPending} onClick={handleDelete} className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{isPending ? "Menghapus..." : "Ya, Hapus"}</button></div></div></div>}
    </div>
  );
}

function StatisticCard({ title, value, description }: { title: string; value: number; description: string }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{title}</p><p className="mt-2 text-3xl font-bold text-[var(--bps-navy)]">{value.toLocaleString("id-ID")}</p><p className="mt-1 text-xs text-slate-400">{description}</p></div>;
}
