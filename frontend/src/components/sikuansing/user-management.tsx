"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  createUser,
  updateUser,
  deleteUser,
} from "@/lib/sikuansing/users";

import type {
  UserFormPayload,
  UserListItem,
  UserManagementData,
  UserRole,
  UserStatus,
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
  const router = useRouter();

  const [users, setUsers] = useState(initialData.users);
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

    const employee = initialData.users.find(
      (item) => item.user_id === user.user_id
    );

    setForm({
      user_id: user.user_id,
      user_name: user.user_name,
      user_status: user.user_status,
      nip: user.pegawai.nip,
      nama_lengkap: user.pegawai.nama_lengkap,

      pangkat_id:
        initialData.pangkat.find(
          (item) => item.nama === employee?.pegawai?.pangkat
        )?.id ?? "",

      jabatan_id:
        initialData.jabatan.find(
          (item) => item.nama === employee?.pegawai?.jabatan
        )?.id ?? "",

      golongan_id:
        initialData.golongan.find(
          (item) => item.nama === employee?.pegawai?.golongan
        )?.id ?? "",

      password: "",
    });

    setMessage("");
    setShowForm(true);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    startTransition(async () => {
      const result = editingUser
        ? await updateUser(form)
        : await createUser(form);

      setMessage(result.message);

      if (result.success) {
        setShowForm(false);
        setEditingUser(null);
        setForm(emptyForm);

        router.refresh();
      }
    });
  }

  function handleDelete(user: UserListItem) {
    if (user.user_role !== "pegawai") return;

    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus pengguna ${user.user_name}?`
    );

    if (!confirmed) return;

    startTransition(async () => {
      const result = await deleteUser(user.user_id);

      setMessage(result.message);

      if (result.success) {
        setUsers((current) =>
          current.filter((item) => item.user_id !== user.user_id)
        );

        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">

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
          onClick={openCreateForm}
          className="rounded-lg bg-[var(--bps-blue)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--bps-navy)]"
        >
          + Tambah Pegawai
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

          <input
            type="search"
            placeholder="Cari username, NIP, nama..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-[var(--bps-blue)] sm:max-w-xs"
          />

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

              {filteredUsers.map((user) => {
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
                            disabled={isPending}
                            onClick={() => openEditForm(user)}
                            className="rounded-md bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                          >
                            Edit
                          </button>

                          <button
                            disabled={isPending}
                            onClick={() => handleDelete(user)}
                            className="rounded-md bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                          >
                            Hapus
                          </button>

                        </div>
                      ) : (
                        <div className="text-center text-xs text-slate-400">
                          Dilindungi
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
                onClick={() => setShowForm(false)}
                className="text-xl text-slate-400 hover:text-slate-700"
              >
                ×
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
                    className="form-input"
                  />
                </FormField>

                <FormField label="NIP">
                  <input
                    required
                    value={form.nip}
                    onChange={(e) =>
                      setForm({ ...form, nip: e.target.value })
                    }
                    className="form-input"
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
                      className="form-input"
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
                    className="form-input"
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
                    className="form-input"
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
                    className="form-input"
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
                    className="form-input"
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
                      className="form-input"
                    />
                  </FormField>
                </div>

              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-5">

                <span className="text-xs text-slate-500">
                  Role akun otomatis ditetapkan sebagai Pegawai.
                </span>

                <div className="flex gap-3">

                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={isPending}
                    className="rounded-lg bg-[var(--bps-blue)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--bps-navy)] disabled:opacity-50"
                  >
                    {isPending
                      ? "Menyimpan..."
                      : editingUser
                        ? "Simpan Perubahan"
                        : "Tambah Pengguna"}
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
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>

      <p className="mt-2 text-3xl font-bold text-[var(--bps-navy)]">
        {value}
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