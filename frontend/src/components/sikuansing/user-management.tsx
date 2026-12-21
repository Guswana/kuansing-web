"use client";

import {
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Pencil,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";

import {
  createUser,
  updateUser,
  deleteUser,
  getEmployeeApplicationPermissions,
  saveEmployeeApplicationPermissions,
} from "@/lib/sikuansing/users";

import type {
  UserFormPayload,
  UserListItem,
  UserManagementData,
  UserRole,
  UserStatus,
  EmployeeApplicationPermission,
} from "@/types/user";

interface Props {
  initialData: UserManagementData;
}

const emptyForm: UserFormPayload = {
  user_name: "",
  user_status: "active",
  nip: "",
  nama_lengkap: "",
  pangkat_id: "",
  jabatan_id: "",
  golongan_id: "",
  password: "",
};

const ITEMS_PER_PAGE = 15;

const inputClassName =
  "w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-800 shadow-2xs outline-none transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-[#0878B9] focus:bg-white focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100";

function roleLabel(role: UserRole) {
  switch (role) {
    case "admin_hub":
      return "Admin Hub";

    case "admin_application":
      return "Admin Aplikasi";

    default:
      return "Pegawai";
  }
}

function statusLabel(status: UserStatus) {
  return status === "active" ? "Aktif" : "Nonaktif";
}

export default function UserManagement({ initialData }: Props) {
  const [currentPage, setCurrentPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState<UserListItem | null>(null);
  const [permissionTarget, setPermissionTarget] = useState<UserListItem | null>(null);
  const [permissionRows, setPermissionRows] = useState<EmployeeApplicationPermission[]>([]);
  const [permissionLoading, setPermissionLoading] = useState(false);

  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const router = useRouter();

  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const users = useMemo(
    () => initialData.users.filter((user) => !deletedIds.includes(user.user_id)),
    [initialData.users, deletedIds]
  );
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<UserListItem | null>(null);
  const [form, setForm] = useState<UserFormPayload>(emptyForm);

  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  const totalUsers = users.length;

  const totalEmployees = users.filter(
    (user) => user.user_role === "pegawai"
  ).length;

  const totalAdmins = users.filter(
    (user) => user.user_role !== "pegawai"
  ).length;

  const filteredUsers = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) return users;

    return users.filter((user) => {
      return (
        user.user_name.toLowerCase().includes(keyword) ||
        user.pegawai?.nip.toLowerCase().includes(keyword) ||
        user.pegawai?.nama_lengkap.toLowerCase().includes(keyword)
      );
    });
  }, [users, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / ITEMS_PER_PAGE)
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedUsers = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;

    return filteredUsers.slice(
      startIndex,
      startIndex + ITEMS_PER_PAGE
    );
  }, [filteredUsers, safeCurrentPage]);

  const startItem =
    filteredUsers.length === 0
      ? 0
      : (safeCurrentPage - 1) * ITEMS_PER_PAGE + 1;

  const endItem = Math.min(
    safeCurrentPage * ITEMS_PER_PAGE,
    filteredUsers.length
  );

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => {
      setToast(null);
    }, 4000);

    return () => clearTimeout(timer);
  }, [toast]);

  function showToast(
    type: "success" | "error",
    message: string
  ) {
    setToast({ type, message });
  }

  function openCreateForm() {
    setEditingUser(null);

    setForm({
      ...emptyForm,
      pangkat_id: initialData.pangkat[0]?.id ?? "",
      jabatan_id: initialData.jabatan[0]?.id ?? "",
      golongan_id: initialData.golongan[0]?.id ?? "",
    });

    setMessage("");
    setShowForm(true);
  }

  function openEditForm(user: UserListItem) {
    if (user.user_role !== "pegawai" || !user.pegawai) return;

    setEditingUser(user);

    setForm({
      user_id: user.user_id,
      user_name: user.user_name,
      user_status: user.user_status,

      nip: user.pegawai.nip,
      nama_lengkap: user.pegawai.nama_lengkap,

      pangkat_id: user.pegawai.pangkat_id,
      jabatan_id: user.pegawai.jabatan_id,
      golongan_id: user.pegawai.golongan_id,

      password: "",
    });

    setMessage("");
    setShowForm(true);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    startTransition(async () => {
      try {
        const result = editingUser
          ? await updateUser(form)
          : await createUser(form);

        if (!result.success) {
          showToast("error", result.message);
          return;
        }

        showToast("success", result.message);

        setShowForm(false);
        setEditingUser(null);
        setForm(emptyForm);

        router.refresh();
      } catch (error) {
        console.error(error);

        showToast(
          "error",
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat menyimpan data."
        );
      }
    });
  }

  function openDeleteConfirmation(user: UserListItem) {
    if (user.user_role !== "pegawai") return;

    setDeleteTarget(user);
  }

  function handleDelete() {
    if (!deleteTarget) return;

    const user = deleteTarget;

    startTransition(async () => {
      try {
        const result = await deleteUser(user.user_id);

        if (!result.success) {
          showToast("error", result.message);
          return;
        }

        showToast("success", result.message);

        setDeletedIds((current) => [...current, user.user_id]);

        setDeleteTarget(null);

        router.refresh();
      } catch (error) {
        console.error(error);

        showToast(
          "error",
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat menghapus pengguna."
        );
      }
    });
}

  async function openPermissionManager(user: UserListItem) {
    if (user.user_role !== "pegawai") return;
    setPermissionTarget(user);
    setPermissionRows([]);
    setPermissionLoading(true);
    try {
      const rows = await getEmployeeApplicationPermissions(user.user_id);
      setPermissionRows(rows);
    } catch (error) {
      setPermissionTarget(null);
      showToast("error", error instanceof Error ? error.message : "Gagal memuat izin aplikasi.");
    } finally {
      setPermissionLoading(false);
    }
  }

  function changePermission(
    applicationId: string,
    field: "application_permission_access" | "application_permission_admin",
    checked: boolean
  ) {
    setPermissionRows((current) => current.map((row) => {
      if (row.application_id !== applicationId) return row;
      if (field === "application_permission_access") {
        return {
          ...row,
          application_permission_access: checked ? "active" : "non_active",
          application_permission_admin: checked ? row.application_permission_admin : "non_active",
        };
      }
      return {
        ...row,
        application_permission_admin: checked ? "active" : "non_active",
        application_permission_access: checked ? "active" : row.application_permission_access,
      };
    }));
  }

  function handleSavePermissions() {
    if (!permissionTarget) return;
    startTransition(async () => {
      const result = await saveEmployeeApplicationPermissions(
        permissionTarget.user_id,
        permissionRows.map((row) => ({
          application_id: row.application_id,
          application_permission_access: row.application_permission_access,
          application_permission_admin: row.application_permission_admin,
        }))
      );
      if (!result.success) {
        showToast("error", result.message);
        return;
      }
      showToast("success", result.message);
      setPermissionTarget(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">

      {/* Toast Notification */}
      {toast && (
        <div className="fixed right-5 top-5 z-[100] w-[calc(100%-2.5rem)] max-w-sm animate-in slide-in-from-top-3 fade-in duration-300">
          <div
            className={`flex items-start gap-3 rounded-xl border bg-white p-4 shadow-xl ${
              toast.type === "success"
                ? "border-green-200"
                : "border-red-200"
            }`}
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                toast.type === "success"
                  ? "bg-green-100 text-green-600"
                  : "bg-red-100 text-red-600"
              }`}
            >
              {toast.type === "success" ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  className="h-5 w-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m5 12 4 4L19 6"
                  />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-5 w-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v4m0 4h.01M10.3 3.9 2.5 17.4A2 2 0 0 0 4.2 20h15.6a2 2 0 0 0 1.7-2.6L13.7 3.9a2 2 0 0 0-3.4 0Z"
                  />
                </svg>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p
                className={`text-sm font-bold ${
                  toast.type === "success"
                    ? "text-green-700"
                    : "text-red-700"
                }`}
              >
                {toast.type === "success"
                  ? "Berhasil"
                  : "Terjadi Kesalahan"}
              </p>

              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {toast.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setToast(null)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Tutup notifikasi"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[var(--bps-navy)]">
            Manajemen Pengguna
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Kelola akun pengguna dan data pegawai SIKUANSING.
          </p>
        </div>

        <button
          type="button"
          disabled={isPending}
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0878B9] to-[#102F68] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-900/15 transition-all duration-200 hover:-translate-y-0.5 hover:from-[#0A88D1] hover:to-[#174086] hover:shadow-lg hover:shadow-blue-600/25 active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <UserPlus className="h-4 w-4" />
          <span>Tambah Pegawai</span>
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <StatisticCard
          title="Total Pengguna"
          value={totalUsers}
          description="Seluruh akun terdaftar"
        />

        <StatisticCard
          title="Pegawai"
          value={totalEmployees}
          description="Akun pengguna pegawai"
        />

        <StatisticCard
          title="Administrator"
          value={totalAdmins}
          description="Admin Hub dan Admin Aplikasi"
        />

      </div>

      {/* Notification */}
      {message && (
        <div className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-[var(--bps-navy)]">
          {message}
        </div>
      )}

      {/* User table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">

          <div>
            <h2 className="font-semibold text-slate-800">
              Daftar Pengguna
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {filteredUsers.length} pengguna ditemukan
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Cari username, NIP, nama..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#0878B9] focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full min-w-[850px] text-left text-sm">

            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">Pengguna</th>
                <th className="px-5 py-4">NIP</th>
                <th className="px-5 py-4">Jabatan</th>
                <th className="px-5 py-4">Role</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-center">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {paginatedUsers.map((user) => {
                const isEmployee = user.user_role === "pegawai";

                return (
                  <tr
                    key={user.user_id}
                    className="transition hover:bg-slate-50"
                  >

                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {user.pegawai?.nama_lengkap ?? user.user_name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        @{user.user_name}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {user.pegawai?.nip ?? "-"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {user.pegawai?.jabatan ?? "-"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          user.user_role === "admin_hub"
                            ? "bg-blue-100 text-blue-800"
                            : user.user_role === "admin_application"
                              ? "bg-purple-100 text-purple-800"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {roleLabel(user.user_role)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          user.user_status === "active"
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {statusLabel(user.user_status)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      {isEmployee ? (
                        <div className="flex justify-center gap-2">

                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => openEditForm(user)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200/80 bg-blue-50/80 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-100 hover:shadow-xs active:translate-y-0 disabled:opacity-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => openPermissionManager(user)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50/80 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-100 hover:shadow-xs active:translate-y-0 disabled:opacity-50"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Izin Aplikasi</span>
                          </button>

                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => openDeleteConfirmation(user)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200/80 bg-red-50/80 px-3 py-1.5 text-xs font-semibold text-red-600 transition-all duration-150 hover:-translate-y-0.5 hover:border-red-300 hover:bg-red-100 hover:shadow-xs active:translate-y-0 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>

                        </div>
                      ) : (
                        <div className="text-center">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                            <Lock className="h-3 w-3" />
                            Dilindungi
                          </span>
                        </div>
                      )}
                    </td>

                  </tr>
                );
              })}

              {filteredUsers.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    Tidak ada pengguna yang ditemukan.
                  </td>
                </tr>
              )}

            </tbody>
          </table>

        </div>
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">

        {/* Information */}
        <p className="text-sm text-slate-500">
          Menampilkan{" "}
          <span className="font-semibold text-slate-800">
            {startItem}-{endItem}
          </span>{" "}
          dari{" "}
          <span className="font-semibold text-slate-800">
            {filteredUsers.length}
          </span>{" "}
          pengguna
        </p>

        {/* Navigation */}
        <div className="flex items-center justify-between gap-2 sm:justify-end">

          <button
            type="button"
            disabled={safeCurrentPage === 1}
            onClick={() =>
              setCurrentPage((page) =>
                Math.max(1, Math.min(page, totalPages) - 1)
              )
            }
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-2xs transition-all hover:border-blue-200 hover:bg-blue-50 hover:text-[#0878B9] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-600"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Sebelumnya</span>
          </button>

          <div className="flex items-center gap-1">

            {Array.from(
              { length: totalPages },
              (_, index) => index + 1
            )
              .filter((page) => {
                return (
                  page === 1 ||
                  page === totalPages ||
                  Math.abs(page - safeCurrentPage) <= 1
                );
              })
              .map((page, index, pages) => {
                const previousPage = pages[index - 1];

                return (
                  <div key={page} className="flex items-center gap-1">

                    {previousPage && page - previousPage > 1 && (
                      <span className="px-1 text-slate-400">
                        ...
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={`h-9 min-w-9 rounded-xl px-3 text-xs font-semibold transition-all ${
                        safeCurrentPage === page
                          ? "bg-gradient-to-r from-[#0878B9] to-[#102F68] text-white shadow-md shadow-blue-900/15"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      {page}
                    </button>

                  </div>
                );
              })}

          </div>

          <button
            type="button"
            disabled={safeCurrentPage === totalPages}
            onClick={() =>
              setCurrentPage((page) =>
                Math.min(totalPages, Math.min(page, totalPages) + 1)
              )
            }
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-2xs transition-all hover:border-blue-200 hover:bg-blue-50 hover:text-[#0878B9] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-600"
          >
            <span>Berikutnya</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

        </div>
      </div>

      {/* Application Permission Modal */}
      {permissionTarget && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[var(--bps-navy)]">Pengaturan Izin Aplikasi</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {permissionTarget.pegawai?.nama_lengkap ?? permissionTarget.user_name} · NIP {permissionTarget.pegawai?.nip ?? "-"}
                </p>
              </div>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setPermissionTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-6">
              <div className="mb-4 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-xs leading-relaxed text-blue-800">
                Admin Hub mengatur akses dan hak Admin Aplikasi. Jika akses aplikasi dinonaktifkan, hak Admin Aplikasi otomatis dinonaktifkan. Role utama pegawai tetap Pegawai.
              </div>
              {permissionLoading ? (
                <div className="py-12 text-center text-sm text-slate-500">Memuat daftar aplikasi...</div>
              ) : permissionRows.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500">Belum ada aplikasi selain SIKUANSING yang terdaftar.</div>
              ) : (
                <div className="space-y-3">
                  {permissionRows.map((row) => (
                    <div key={row.application_id} className="rounded-xl border border-slate-200 p-4">
                      <div className="mb-3">
                        <h3 className="font-semibold text-slate-800">{row.application_name}</h3>
                        {row.application_description && <p className="mt-1 text-xs text-slate-500">{row.application_description}</p>}
                        {row.application_url && <p className="mt-1 break-all text-xs text-slate-400">{row.application_url}</p>}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-3">
                          <span><span className="block text-sm font-medium text-slate-700">Akses Aplikasi</span><span className="text-xs text-slate-500">Pegawai dapat membuka aplikasi</span></span>
                          <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={row.application_permission_access === "active"} onChange={(e) => changePermission(row.application_id, "application_permission_access", e.target.checked)} />
                        </label>
                        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-3">
                          <span><span className="block text-sm font-medium text-slate-700">Admin Aplikasi</span><span className="text-xs text-slate-500">Pegawai dapat mengelola aplikasi</span></span>
                          <input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={row.application_permission_admin === "active"} onChange={(e) => changePermission(row.application_id, "application_permission_admin", e.target.checked)} />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-200 px-6 py-4">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setPermissionTarget(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isPending || permissionLoading || permissionRows.length === 0}
                onClick={handleSavePermissions}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0878B9] to-[#102F68] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-900/15 transition-all hover:-translate-y-0.5 hover:from-[#0A88D1] hover:to-[#174086] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>{isPending ? "Menyimpan..." : "Simpan Izin"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md animate-in zoom-in-95 fade-in duration-200 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">

            {/* Icon */}
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-7 w-7"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 6h18m-2 0-.9 14H5.9L5 6m4 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-5 4v6m4-6v6"
                />
              </svg>
            </div>

            {/* Content */}
            <div className="mt-5 text-center">
              <h2 className="text-lg font-bold text-slate-800">
                Hapus Pengguna?
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                Apakah Anda yakin ingin menghapus akun berikut?
              </p>
            </div>

            {/* User Information */}
            <div className="mt-5 rounded-xl border border-red-100 bg-red-50 p-4">
              <p className="font-semibold text-slate-800">
                {deleteTarget.pegawai?.nama_lengkap ?? deleteTarget.user_name}
              </p>

              <p className="mt-1 text-sm text-slate-600">
                Username: @{deleteTarget.user_name}
              </p>

              <p className="text-sm text-slate-600">
                NIP: {deleteTarget.pegawai?.nip ?? "-"}
              </p>
            </div>

            <p className="mt-4 text-center text-xs leading-relaxed text-red-600">
              Tindakan ini tidak dapat dibatalkan. Data akun dan detail pegawai yang terkait akan dihapus.
            </p>

            {/* Actions */}
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="button"
                disabled={isPending}
                onClick={handleDelete}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-red-600/20 transition-all hover:-translate-y-0.5 hover:from-red-500 hover:to-rose-500 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                <span>{isPending ? "Menghapus..." : "Ya, Hapus"}</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">

          <div className="my-auto w-full max-w-2xl rounded-xl bg-white shadow-xl">

            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">

              <div>
                <h2 className="text-lg font-bold text-[var(--bps-navy)]">
                  {editingUser ? "Edit Pegawai" : "Tambah Pegawai"}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {editingUser
                    ? "Perbarui informasi akun pegawai."
                    : "Buat akun baru khusus pengguna pegawai."}
                </p>
              </div>

              <button
                type="button"
                disabled={isPending}
                onClick={() => setShowForm(false)}
                aria-label="Tutup modal"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>

            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">

              <div className="grid gap-5 sm:grid-cols-2">

                <FormField label="Username">
                  <input
                    required
                    value={form.user_name}
                    onChange={(e) =>
                      setForm({ ...form, user_name: e.target.value })
                    }
                    className={inputClassName}
                  />
                </FormField>

                <FormField label="NIP">
                  <input
                    required
                    value={form.nip}
                    onChange={(e) =>
                      setForm({ ...form, nip: e.target.value })
                    }
                    className={inputClassName}
                  />
                </FormField>

                <div className="sm:col-span-2">
                  <FormField label="Nama Lengkap">
                    <input
                      required
                      value={form.nama_lengkap}
                      onChange={(e) =>
                        setForm({ ...form, nama_lengkap: e.target.value })
                      }
                      className={inputClassName}
                    />
                  </FormField>
                </div>

                <FormField label="Pangkat">
                  <select
                    required
                    value={form.pangkat_id}
                    onChange={(e) =>
                      setForm({ ...form, pangkat_id: e.target.value })
                    }
                    className={inputClassName}
                  >
                    <option value="">Pilih pangkat</option>

                    {initialData.pangkat.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nama}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Jabatan">
                  <select
                    required
                    value={form.jabatan_id}
                    onChange={(e) =>
                      setForm({ ...form, jabatan_id: e.target.value })
                    }
                    className={inputClassName}
                  >
                    <option value="">Pilih jabatan</option>

                    {initialData.jabatan.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nama}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Golongan">
                  <select
                    required
                    value={form.golongan_id}
                    onChange={(e) =>
                      setForm({ ...form, golongan_id: e.target.value })
                    }
                    className={inputClassName}
                  >
                    <option value="">Pilih golongan</option>

                    {initialData.golongan.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nama}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Status Akun">
                  <select
                    value={form.user_status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        user_status: e.target.value as UserStatus,
                      })
                    }
                    className={inputClassName}
                  >
                    <option value="active">Aktif</option>
                    <option value="non_active">Nonaktif</option>
                  </select>
                </FormField>

                <div className="sm:col-span-2">
                  <FormField label={editingUser ? "Password Baru (Opsional)" : "Password"}>
                    <input
                      type="password"
                      required={!editingUser}
                      minLength={8}
                      autoComplete="new-password"
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      placeholder={
                        editingUser
                          ? "Kosongkan jika tidak ingin mengubah password"
                          : "Minimal 8 karakter"
                      }
                      className={inputClassName}
                    />
                  </FormField>
                </div>

              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-5">

                <span className="text-xs text-slate-500">
                  Role akun otomatis ditetapkan sebagai Pegawai.
                </span>

                <div className="flex gap-2.5">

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
                    <span>
                      {isPending
                        ? "Menyimpan..."
                        : editingUser
                          ? "Simpan Perubahan"
                          : "Tambah Pengguna"}
                    </span>
                  </button>

                </div>

              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}

/**
 * Komponen statistik.
 */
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
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <p className="text-sm font-medium text-slate-500">{title}</p>

      <p className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--bps-navy)]">
        {value.toLocaleString("id-ID")}
      </p>

      <p className="mt-1 text-xs text-slate-400">
        {description}
      </p>
    </div>
  );
}

/**
 * Komponen label dan input.
 */
function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700">
        {label}
      </span>

      {children}
    </label>
  );
}