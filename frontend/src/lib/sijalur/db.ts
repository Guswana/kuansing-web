import 'server-only'

import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { supabase } from '@/lib/supabase/server'
import { BPS_INFO, SIJALUR_APPLICATION_NAME, STORAGE_BUCKET } from '@/lib/sijalur/constants'
import { parseKegiatanSlots } from '@/lib/sijalur/overtime'
import {
  checkTotpRateLimit,
  decryptTotpSecret,
  encryptTotpSecret,
  generateTotpSecretBase32,
  recordTotpFailure,
  recordTotpSuccess,
  verifyTotpCodeServer,
} from '@/lib/sijalur/totp-server'
import type {
  AdminAccountMfaInfo,
  LaporanLembur,
  Pegawai,
  PegawaiMfaStatus,
  PegawaiSnapshot,
  PermintaanLembur,
  PermintaanStatus,
  SptplArsip,
  SptplPegawaiEntry,
  StatusKepegawaian,
} from '@/types/sijalur'

const DEFAULT_PEGAWAI_PASSWORD = 'kuansing1401'

function safeJsonArray<T>(val: unknown): T[] {
  if (Array.isArray(val)) return val as T[]
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val)
      return Array.isArray(parsed) ? (parsed as T[]) : []
    } catch {
      return []
    }
  }
  return []
}

function normalizeStatusKepegawaian(val: unknown): StatusKepegawaian {
  return String(val ?? 'PNS').toUpperCase().includes('PPPK') ? 'PPPK' : 'PNS'
}

function normalizePermintaanStatus(val: unknown): PermintaanStatus {
  const s = String(val ?? '').trim().toLowerCase()
  if (s.includes('setuju') || s === 'approved') return 'disetujui'
  if (s.includes('tolak') || s === 'rejected') return 'ditolak'
  return 'menunggu'
}

/**
 * Extracts HH:MM in Asia/Jakarta (WIB, UTC+7) cleanly from TIME ("08:00:00"),
 * TEXT ("08:00"), or PostgreSQL TIMESTAMPTZ ISO strings ("2026-12-13T01:00:00+00:00").
 */
export function normalizeTimeWIB(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return null
  const str = String(val).trim()
  const plainMatch = str.match(/^(\d{1,2}):(\d{2})/)
  if (plainMatch) {
    return `${plainMatch[1].padStart(2, '0')}:${plainMatch[2]}`
  }
  const dt = new Date(str)
  if (!Number.isNaN(dt.getTime())) {
    const formatted = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(dt)
    return formatted.replace(/^24:/, '00:')
  }
  return str.slice(0, 5)
}

function toPegawaiSnapshot(p: Pegawai): PegawaiSnapshot {
  return {
    id: p.id,
    nama: p.nama,
    nip: p.nip,
    golongan: p.golongan,
    jabatan: p.jabatan,
    status_kepegawaian: p.status_kepegawaian,
  }
}

function extractStoragePathFromPublicUrl(url: string): string | null {
  if (!url) return null
  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`
  const idx = url.indexOf(marker)
  if (idx === -1) return null
  const rawPath = url.slice(idx + marker.length).split('?')[0]
  try {
    return decodeURIComponent(rawPath)
  } catch {
    return rawPath
  }
}

async function getSijalurAppIdInternal(): Promise<string | null> {
  const { data } = await supabase
    .from('applications')
    .select('application_id')
    .ilike('application_name', SIJALUR_APPLICATION_NAME)
    .maybeSingle()
  return data?.application_id ?? null
}

/* ============================================================================
   MASTER PEGAWAI (100% TERINTEGRASI DENGAN SIKUANSING `users` + `user_pegawai`)
   ============================================================================ */

async function loadPegawaiInternal(options?: {
  includeInactive?: boolean
  onlyWithSijalurAccess?: boolean
}): Promise<Pegawai[]> {
  const sijalurAppId = await getSijalurAppIdInternal()

  const [usersRes, upRes, pangkatRes, jabatanRes, golonganRes, permsRes] = await Promise.all([
    supabase
      .from('users')
      .select('user_id, user_name, user_role, user_status, created_at')
      .eq('user_role', 'pegawai'),
    supabase
      .from('user_pegawai')
      .select(
        'user_id, user_pegawai_nip, user_pegawai_nama_lengkap, user_pegawai_pangkat, user_pegawai_jabatan_id, user_pegawai_golongan_id'
      ),
    supabase
      .from('user_pegawai_pangkat')
      .select('user_pegawai_pangkat_id, user_pegawai_pangkat_nama'),
    supabase
      .from('user_pegawai_jabatan')
      .select('user_pegawai_jabatan_id, user_pegawai_jabatan_nama'),
    supabase
      .from('user_pegawai_golongan')
      .select('user_pegawai_golongan_id, user_pegawai_golongan_nama'),
    sijalurAppId
      ? supabase
          .from('applications_permissions')
          .select('user_id, application_permission_admin, application_permission_access')
          .eq('application_id', sijalurAppId)
      : Promise.resolve({ data: [], error: null }),
  ])

  if (usersRes.error) throw new Error(`Gagal memuat tabel users: ${usersRes.error.message}`)
  if (upRes.error) throw new Error(`Gagal memuat tabel user_pegawai: ${upRes.error.message}`)

  const userMap = new Map((usersRes.data ?? []).map((u) => [u.user_id, u]))
  const pangkatMap = new Map(
    (pangkatRes.data ?? []).map((p) => [p.user_pegawai_pangkat_id, p.user_pegawai_pangkat_nama])
  )
  const jabatanMap = new Map(
    (jabatanRes.data ?? []).map((j) => [j.user_pegawai_jabatan_id, j.user_pegawai_jabatan_nama])
  )
  const golonganMap = new Map(
    (golonganRes.data ?? []).map((g) => [g.user_pegawai_golongan_id, g.user_pegawai_golongan_nama])
  )
  const permMap = new Map((permsRes.data ?? []).map((p) => [p.user_id, p]))

  const list: Pegawai[] = []
  for (const up of upRes.data ?? []) {
    const user = userMap.get(up.user_id)
    if (!user) continue

    const isActive = user.user_status === 'active'
    if (!options?.includeInactive && !isActive) continue

    const perm = permMap.get(up.user_id)
    const canAccess = perm ? perm.application_permission_access === 'active' : true
    const isAdminApp = perm ? perm.application_permission_admin === 'active' : false

    if (options?.onlyWithSijalurAccess && !canAccess && !isAdminApp) continue

    const pangkat = pangkatMap.get(up.user_pegawai_pangkat ?? '') ?? ''
    const jabatan = jabatanMap.get(up.user_pegawai_jabatan_id ?? '') ?? ''
    const golongan = golonganMap.get(up.user_pegawai_golongan_id ?? '') ?? ''
    const statusKepegawaian: StatusKepegawaian = pangkat.toUpperCase().includes('PPPK')
      ? 'PPPK'
      : 'PNS'
    const isPimpinan = jabatan.toLowerCase().includes('kepala bps')

    list.push({
      id: up.user_id,
      user_name: user.user_name,
      nama: up.user_pegawai_nama_lengkap,
      nip: up.user_pegawai_nip,
      golongan: golongan || '-',
      jabatan: jabatan || '-',
      pangkat: pangkat || (statusKepegawaian === 'PPPK' ? 'PPPK' : '-'),
      status_kepegawaian: statusKepegawaian,
      is_pimpinan: isPimpinan,
      is_active: isActive,
      can_access_sijalur: canAccess,
      is_admin_sijalur: isAdminApp,
      created_at: user.created_at,
    })
  }

  return list.sort((a, b) => a.nama.localeCompare(b.nama, 'id'))
}

export async function listPegawai(options?: {
  onlyWithSijalurAccess?: boolean
}): Promise<Pegawai[]> {
  return loadPegawaiInternal({
    includeInactive: false,
    onlyWithSijalurAccess: options?.onlyWithSijalurAccess,
  })
}

export async function getAllPegawaiMap(): Promise<Map<string, Pegawai>> {
  const all = await loadPegawaiInternal({ includeInactive: true })
  return new Map(all.map((p) => [p.id, p]))
}

export async function getPegawaiById(userId: string): Promise<Pegawai | null> {
  const all = await loadPegawaiInternal({ includeInactive: true })
  return all.find((p) => p.id === userId) ?? null
}

async function resolveOrCreateMasterId(
  table: 'user_pegawai_pangkat' | 'user_pegawai_jabatan' | 'user_pegawai_golongan',
  idCol: string,
  nameCol: string,
  rawValue: string
): Promise<string> {
  const clean = rawValue.trim()
  if (!clean) {
    throw new Error(`Nilai master ${table} tidak boleh kosong.`)
  }
  const { data: allRows, error: fetchErr } = await supabase
    .from(table)
    .select(`${idCol}, ${nameCol}`)

  if (fetchErr) {
    throw new Error(`Gagal membaca master ${table}: ${fetchErr.message}`)
  }

  const matched = (allRows as unknown as Array<Record<string, string>> | null)?.find(
    (r) => (r[nameCol] ?? '').trim().toLowerCase() === clean.toLowerCase()
  )
  if (matched) return matched[idCol]

  const newId = randomUUID()
  const { error: insertErr } =
    table === 'user_pegawai_pangkat'
      ? await supabase
          .from('user_pegawai_pangkat')
          .insert({ user_pegawai_pangkat_id: newId, user_pegawai_pangkat_nama: clean })
      : table === 'user_pegawai_jabatan'
        ? await supabase
            .from('user_pegawai_jabatan')
            .insert({ user_pegawai_jabatan_id: newId, user_pegawai_jabatan_nama: clean })
        : await supabase
            .from('user_pegawai_golongan')
            .insert({ user_pegawai_golongan_id: newId, user_pegawai_golongan_nama: clean })
  if (insertErr) {
    throw new Error(`Gagal menambahkan nilai '${clean}' pada ${table}: ${insertErr.message}`)
  }
  return newId
}

async function generateUniqueUsername(fullName: string, status: StatusKepegawaian): Promise<string> {
  const baseName = (fullName.split(',')[0] ?? fullName)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]+/g, ' ')
    .trim()
  const words = baseName.split(/\s+/).filter(Boolean)
  let baseSlug = words.slice(0, 2).join('.') || 'pegawai'
  if (status === 'PPPK' && !baseSlug.endsWith('-pppk')) {
    baseSlug = `${baseSlug}-pppk`
  }

  const { data: existing } = await supabase.from('users').select('user_name')
  const taken = new Set((existing ?? []).map((u) => u.user_name.toLowerCase()))
  if (!taken.has(baseSlug)) return baseSlug

  let suffix = 2
  while (taken.has(`${baseSlug}${suffix}`)) {
    suffix++
  }
  return `${baseSlug}${suffix}`
}

export async function createPegawaiInSikuansing(input: {
  nama: string
  nip: string
  golongan: string
  jabatan: string
  pangkat?: string
  status_kepegawaian: StatusKepegawaian
  is_pimpinan?: boolean
}): Promise<Pegawai> {
  const nama = input.nama.trim()
  const nip = input.nip.trim()
  const golongan = input.golongan.trim()
  const status = normalizeStatusKepegawaian(input.status_kepegawaian)
  const pangkatName =
    status === 'PPPK' ? 'PPPK' : input.pangkat?.trim() || 'Penata Muda'
  const jabatanName = input.is_pimpinan ? 'Kepala BPS' : input.jabatan.trim()

  const [pangkatId, jabatanId, golonganId, userName, passwordHash, sijalurAppId] =
    await Promise.all([
      resolveOrCreateMasterId(
        'user_pegawai_pangkat',
        'user_pegawai_pangkat_id',
        'user_pegawai_pangkat_nama',
        pangkatName
      ),
      resolveOrCreateMasterId(
        'user_pegawai_jabatan',
        'user_pegawai_jabatan_id',
        'user_pegawai_jabatan_nama',
        jabatanName
      ),
      resolveOrCreateMasterId(
        'user_pegawai_golongan',
        'user_pegawai_golongan_id',
        'user_pegawai_golongan_nama',
        golongan
      ),
      generateUniqueUsername(nama, status),
      bcrypt.hash(DEFAULT_PEGAWAI_PASSWORD, 12),
      getSijalurAppIdInternal(),
    ])

  const userId = randomUUID()
  const nowIso = new Date().toISOString()

  const { error: userErr } = await supabase.from('users').insert({
    user_id: userId,
    user_name: userName,
    user_role: 'pegawai',
    user_status: 'active',
    created_at: nowIso,
    updated_at: nowIso,
  })
  if (userErr) {
    throw new Error(
      userErr.code === '23505'
        ? `Username '${userName}' sudah terdaftar di SIKUANSING.`
        : `Gagal membuat akun pegawai: ${userErr.message}`
    )
  }

  const { error: pegErr } = await supabase.from('user_pegawai').insert({
    user_id: userId,
    user_pegawai_nip: nip,
    user_pegawai_password: passwordHash,
    user_pegawai_nama_lengkap: nama,
    user_pegawai_pangkat: pangkatId,
    user_pegawai_jabatan_id: jabatanId,
    user_pegawai_golongan_id: golonganId,
  })
  if (pegErr) {
    await supabase.from('users').delete().eq('user_id', userId).eq('user_role', 'pegawai')
    throw new Error(
      pegErr.code === '23505'
        ? 'NIP tersebut sudah terdaftar di database SIKUANSING.'
        : `Gagal menyimpan detail pegawai: ${pegErr.message}`
    )
  }

  if (sijalurAppId) {
    await supabase.from('applications_permissions').upsert(
      {
        application_permission_id: randomUUID(),
        application_id: sijalurAppId,
        user_id: userId,
        application_permission_admin: 'non_active',
        application_permission_access: 'active',
        updated_by: null,
        updated_at: nowIso,
      },
      { onConflict: 'user_id,application_id' }
    )
  }

  const created = await getPegawaiById(userId)
  if (!created) throw new Error('Pegawai berhasil dibuat namun gagal dibaca kembali.')
  return created
}

export async function updatePegawaiInSikuansing(
  userId: string,
  patch: Partial<
    Pick<
      Pegawai,
      'nama' | 'nip' | 'golongan' | 'jabatan' | 'pangkat' | 'status_kepegawaian' | 'is_pimpinan'
    >
  >
): Promise<Pegawai> {
  const existing = await getPegawaiById(userId)
  if (!existing) throw new Error('Data pegawai tidak ditemukan di SIKUANSING.')

  const nextStatus = patch.status_kepegawaian ?? existing.status_kepegawaian
  const nextNama = patch.nama?.trim() || existing.nama
  const nextNip = patch.nip?.trim() || existing.nip
  const nextGolongan = patch.golongan?.trim() || existing.golongan
  const nextPangkat =
    nextStatus === 'PPPK'
      ? 'PPPK'
      : patch.pangkat?.trim() || (existing.pangkat && existing.pangkat !== 'PPPK' ? existing.pangkat : 'Penata Muda')

  let nextJabatan = patch.jabatan?.trim() || existing.jabatan
  if (patch.is_pimpinan === true) {
    nextJabatan = 'Kepala BPS'
    // Demote any previous Kepala BPS so only 1 Kepala BPS is active
    const kepalaJabatanId = await resolveOrCreateMasterId(
      'user_pegawai_jabatan',
      'user_pegawai_jabatan_id',
      'user_pegawai_jabatan_nama',
      'Kepala BPS'
    )
    const fallbackJabatanId = await resolveOrCreateMasterId(
      'user_pegawai_jabatan',
      'user_pegawai_jabatan_id',
      'user_pegawai_jabatan_nama',
      'Statistisi Ahli Madya'
    )
    await supabase
      .from('user_pegawai')
      .update({ user_pegawai_jabatan_id: fallbackJabatanId })
      .eq('user_pegawai_jabatan_id', kepalaJabatanId)
      .neq('user_id', userId)
  } else if (patch.is_pimpinan === false && nextJabatan.toLowerCase().includes('kepala bps')) {
    nextJabatan = 'Statistisi Ahli Madya'
  }

  const [pangkatId, jabatanId, golonganId] = await Promise.all([
    resolveOrCreateMasterId(
      'user_pegawai_pangkat',
      'user_pegawai_pangkat_id',
      'user_pegawai_pangkat_nama',
      nextPangkat
    ),
    resolveOrCreateMasterId(
      'user_pegawai_jabatan',
      'user_pegawai_jabatan_id',
      'user_pegawai_jabatan_nama',
      nextJabatan
    ),
    resolveOrCreateMasterId(
      'user_pegawai_golongan',
      'user_pegawai_golongan_id',
      'user_pegawai_golongan_nama',
      nextGolongan
    ),
  ])

  const { error: upErr } = await supabase
    .from('user_pegawai')
    .update({
      user_pegawai_nama_lengkap: nextNama,
      user_pegawai_nip: nextNip,
      user_pegawai_pangkat: pangkatId,
      user_pegawai_jabatan_id: jabatanId,
      user_pegawai_golongan_id: golonganId,
    })
    .eq('user_id', userId)

  if (upErr) {
    throw new Error(
      upErr.code === '23505'
        ? 'NIP tersebut sudah digunakan oleh pegawai lain.'
        : `Gagal memperbarui data pegawai: ${upErr.message}`
    )
  }

  await supabase
    .from('users')
    .update({ updated_at: new Date().toISOString() })
    .eq('user_id', userId)

  const updated = await getPegawaiById(userId)
  if (!updated) throw new Error('Gagal membaca ulang data pegawai yang diperbarui.')
  return updated
}

export async function deleteOrDeactivatePegawaiInSikuansing(
  userId: string
): Promise<{ mode: 'deleted' | 'deactivated' }> {
  const existing = await getPegawaiById(userId)
  if (!existing) throw new Error('Data pegawai tidak ditemukan.')
  if (existing.is_pimpinan) {
    throw new Error('Tetapkan Kepala BPS pengganti terlebih dahulu sebelum menghapus data ini.')
  }

  const [permCountRes, lapCountRes] = await Promise.all([
    supabase
      .from('permintaan_lembur')
      .select('id', { count: 'exact', head: true })
      .eq('pegawai_id', userId),
    supabase
      .from('laporan_lembur')
      .select('id', { count: 'exact', head: true })
      .eq('pegawai_id', userId),
  ])

  const hasHistory = (permCountRes.count ?? 0) + (lapCountRes.count ?? 0) > 0

  if (hasHistory) {
    // Soft-deactivate to keep historical overtime reports/archives intact
    const nowIso = new Date().toISOString()
    await supabase
      .from('users')
      .update({ user_status: 'non_active', updated_at: nowIso })
      .eq('user_id', userId)
      .eq('user_role', 'pegawai')

    const sijalurAppId = await getSijalurAppIdInternal()
    if (sijalurAppId) {
      await supabase
        .from('applications_permissions')
        .update({
          application_permission_access: 'non_active',
          application_permission_admin: 'non_active',
          updated_at: nowIso,
        })
        .eq('user_id', userId)
        .eq('application_id', sijalurAppId)
    }
    return { mode: 'deactivated' }
  }

  const { error } = await supabase
    .from('users')
    .delete()
    .eq('user_id', userId)
    .eq('user_role', 'pegawai')

  if (error) throw new Error(`Gagal menghapus pegawai: ${error.message}`)
  return { mode: 'deleted' }
}

/* ============================================================================
   GOOGLE AUTHENTICATOR (SIKUANSING `user_pegawai_authenticator`)
   ============================================================================ */

export async function beginPegawaiAuthenticator(userId: string): Promise<{
  enrolled: boolean
  secret?: string
}> {
  const { data: rows, error } = await supabase
    .from('user_pegawai_authenticator')
    .select('user_pegawai_authenticator_id, authenticator_secret, authenticator_status')
    .eq('user_id', userId)
    .in('authenticator_status', ['active', 'pending'])
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Gagal membaca status Google Authenticator: ${error.message}`)
  }

  const activeRow = (rows ?? []).find((r) => r.authenticator_status === 'active')
  if (activeRow) {
    return { enrolled: true }
  }

  const pendingRow = (rows ?? []).find((r) => r.authenticator_status === 'pending')
  if (pendingRow) {
    return {
      enrolled: false,
      secret: decryptTotpSecret(pendingRow.authenticator_secret),
    }
  }

  const plainSecret = generateTotpSecretBase32()
  const encryptedSecret = encryptTotpSecret(plainSecret)
  const nowIso = new Date().toISOString()

  const { error: insertErr } = await supabase.from('user_pegawai_authenticator').insert({
    user_pegawai_authenticator_id: randomUUID(),
    user_id: userId,
    authenticator_secret: encryptedSecret,
    authenticator_status: 'pending',
    authenticator_verified_at: null,
    created_at: nowIso,
    updated_at: nowIso,
  })

  if (insertErr) {
    throw new Error(`Gagal membuat kunci Google Authenticator: ${insertErr.message}`)
  }

  return { enrolled: false, secret: plainSecret }
}

export async function verifyPegawaiAuthenticator(
  userId: string,
  code: string
): Promise<{ valid: boolean; newlyEnrolled?: boolean; error?: string }> {
  const cleanCode = code.replace(/\D/g, '')
  if (cleanCode.length !== 6) {
    return {
      valid: false,
      error: 'Masukkan tepat 6 digit angka dari aplikasi Google Authenticator.',
    }
  }

  const limit = checkTotpRateLimit(userId)
  if (limit.locked) {
    return { valid: false, error: limit.error }
  }

  const { data: rows, error } = await supabase
    .from('user_pegawai_authenticator')
    .select('user_pegawai_authenticator_id, authenticator_secret, authenticator_status')
    .eq('user_id', userId)
    .in('authenticator_status', ['active', 'pending'])
    .order('created_at', { ascending: false })

  if (error) {
    return { valid: false, error: `Gagal memuat data Authenticator: ${error.message}` }
  }

  const target =
    (rows ?? []).find((r) => r.authenticator_status === 'active') ??
    (rows ?? []).find((r) => r.authenticator_status === 'pending')

  if (!target) {
    return {
      valid: false,
      error: 'Google Authenticator belum diinisialisasi. Muat ulang dan scan QR Code.',
    }
  }

  let plainSecret: string
  try {
    plainSecret = decryptTotpSecret(target.authenticator_secret)
  } catch {
    return {
      valid: false,
      error: 'Secret Google Authenticator rusak. Minta Admin mereset 2FA Anda.',
    }
  }

  if (!verifyTotpCodeServer(plainSecret, cleanCode)) {
    return { valid: false, error: recordTotpFailure(userId) }
  }

  recordTotpSuccess(userId)
  const wasPending = target.authenticator_status !== 'active'
  const nowIso = new Date().toISOString()

  // Upgrade plaintext migrated secrets to encrypted-at-rest automatically
  const updatedSecret = target.authenticator_secret.startsWith('enc:v1:')
    ? target.authenticator_secret
    : encryptTotpSecret(plainSecret)

  await supabase
    .from('user_pegawai_authenticator')
    .update({
      authenticator_secret: updatedSecret,
      authenticator_status: 'active',
      authenticator_verified_at: nowIso,
      updated_at: nowIso,
    })
    .eq('user_pegawai_authenticator_id', target.user_pegawai_authenticator_id)

  return { valid: true, newlyEnrolled: wasPending }
}

export async function listPegawaiMfaStatusFromDb(): Promise<Record<string, PegawaiMfaStatus>> {
  const { data, error } = await supabase
    .from('user_pegawai_authenticator')
    .select('user_id, authenticator_status, authenticator_verified_at, created_at, updated_at')
    .in('authenticator_status', ['active', 'pending'])

  if (error) {
    throw new Error(`Gagal memuat status 2FA pegawai: ${error.message}`)
  }

  const map: Record<string, PegawaiMfaStatus> = {}
  for (const row of data ?? []) {
    const existing = map[row.user_id]
    const isEnabled = row.authenticator_status === 'active'
    if (!existing || isEnabled) {
      map[row.user_id] = {
        pegawai_id: row.user_id,
        enabled: isEnabled,
        enrolled_at: row.created_at ?? null,
        last_verified_at: row.authenticator_verified_at ?? row.updated_at ?? null,
      }
    }
  }
  return map
}

export async function listAdminAccountsMfaFromDb(): Promise<AdminAccountMfaInfo[]> {
  const sijalurAppId = await getSijalurAppIdInternal()

  const [usersRes, permsRes, authRes, sessionsRes] = await Promise.all([
    supabase
      .from('users')
      .select('user_id, user_name, user_role, user_status')
      .eq('user_status', 'active'),
    sijalurAppId
      ? supabase
          .from('applications_permissions')
          .select('user_id, application_permission_admin')
          .eq('application_id', sijalurAppId)
          .eq('application_permission_admin', 'active')
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from('user_pegawai_authenticator')
      .select('user_id, authenticator_status')
      .in('authenticator_status', ['active', 'pending']),
    supabase
      .from('user_sessions')
      .select('user_id, created_at')
      .order('created_at', { ascending: false }),
  ])

  const sijalurAdminIds = new Set((permsRes.data ?? []).map((p) => p.user_id))
  const authByUser = new Map<string, { enabled: boolean; count: number }>()
  for (const a of authRes.data ?? []) {
    const cur = authByUser.get(a.user_id) ?? { enabled: false, count: 0 }
    cur.count += 1
    if (a.authenticator_status === 'active') cur.enabled = true
    authByUser.set(a.user_id, cur)
  }
  const lastSignInByUser = new Map<string, string>()
  for (const s of sessionsRes.data ?? []) {
    if (!lastSignInByUser.has(s.user_id)) {
      lastSignInByUser.set(s.user_id, s.created_at)
    }
  }

  const admins: AdminAccountMfaInfo[] = []
  for (const u of usersRes.data ?? []) {
    const isHub = u.user_role === 'admin_hub'
    const isAppAdmin = u.user_role === 'admin_application' && sijalurAdminIds.has(u.user_id)
    const isPegawaiAdmin = u.user_role === 'pegawai' && sijalurAdminIds.has(u.user_id)
    if (!isHub && !isAppAdmin && !isPegawaiAdmin) continue

    const mfa = authByUser.get(u.user_id) ?? { enabled: false, count: 0 }
    admins.push({
      user_id: u.user_id,
      email: u.user_name,
      is_super_admin: isHub || isAppAdmin,
      totp_enabled: mfa.enabled,
      totp_count: mfa.count,
      last_sign_in_at: lastSignInByUser.get(u.user_id) ?? null,
    })
  }

  return admins.sort((a, b) => {
    if (a.is_super_admin !== b.is_super_admin) return a.is_super_admin ? -1 : 1
    return a.email.localeCompare(b.email, 'id')
  })
}

export async function resetUserAuthenticatorInDb(userId: string): Promise<void> {
  const { error } = await supabase
    .from('user_pegawai_authenticator')
    .delete()
    .eq('user_id', userId)

  if (error) {
    throw new Error(`Gagal mereset Google Authenticator: ${error.message}`)
  }
}

export async function resetAllPegawaiAuthenticatorsInDb(): Promise<number> {
  const { count } = await supabase
    .from('user_pegawai_authenticator')
    .select('user_pegawai_authenticator_id', { count: 'exact', head: true })

  const { error } = await supabase
    .from('user_pegawai_authenticator')
    .delete()
    .neq('user_pegawai_authenticator_id', '00000000-0000-0000-0000-000000000000')

  if (error) {
    throw new Error(`Gagal mereset massal Google Authenticator: ${error.message}`)
  }
  return count ?? 0
}

/* ============================================================================
   PERMINTAAN LEMBUR (`permintaan_lembur`)
   ============================================================================ */

function hydratePermintaan(
  row: Record<string, unknown>,
  pegawaiMap: Map<string, Pegawai>
): PermintaanLembur {
  const pegawaiId = row.pegawai_id ? String(row.pegawai_id) : ''
  const matchedPeg = pegawaiId ? pegawaiMap.get(pegawaiId) : undefined
  const pegawaiList: PegawaiSnapshot[] = matchedPeg
    ? [toPegawaiSnapshot(matchedPeg)]
    : safeJsonArray<PegawaiSnapshot>(row.pegawai_list)

  const rawDates = safeJsonArray<string>(row.tanggal_list).filter(Boolean)

  return {
    id: String(row.id ?? ''),
    dari: String(row.dari_jabatan ?? row.dari ?? BPS_INFO.defaultPengaju.dari),
    penandatangan_nama: String(
      row.nama_pengaju ?? row.penandatangan_nama ?? BPS_INFO.defaultPengaju.nama
    ),
    penandatangan_nip: String(
      row.nip_pengaju ?? row.penandatangan_nip ?? BPS_INFO.defaultPengaju.nip
    ),
    pegawai_list: pegawaiList,
    tanggal_mulai: String(row.tanggal_mulai ?? ''),
    tanggal_selesai: String(row.tanggal_selesai ?? row.tanggal_mulai ?? ''),
    tanggal_list: rawDates.length > 0 ? rawDates : undefined,
    kegiatan: String(row.kegiatan ?? ''),
    alasan: String(row.alasan ?? ''),
    tanggal_form: String(row.tanggal_form ?? row.tanggal_mulai ?? ''),
    kode_akun: String(row.kode_akun ?? BPS_INFO.defaultKodeAkun),
    status: normalizePermintaanStatus(row.status),
    catatan_admin: row.catatan_admin ? String(row.catatan_admin) : null,
    nomor_spkl: row.nomor_spkl ? String(row.nomor_spkl) : null,
    tanggal_spkl: row.tanggal_spkl ? String(row.tanggal_spkl) : null,
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  }
}

export async function listPermintaanLemburFromDb(
  pegawaiMapOverride?: Map<string, Pegawai>
): Promise<PermintaanLembur[]> {
  const [pegawaiMap, res] = await Promise.all([
    pegawaiMapOverride ? Promise.resolve(pegawaiMapOverride) : getAllPegawaiMap(),
    supabase.from('permintaan_lembur').select('*').order('created_at', { ascending: false }),
  ])
  if (res.error) throw new Error(`Gagal memuat permintaan lembur: ${res.error.message}`)
  return (res.data ?? []).map((row) =>
    hydratePermintaan(row as Record<string, unknown>, pegawaiMap)
  )
}

export async function createPermintaanLemburInDb(
  input: Omit<PermintaanLembur, 'id' | 'status' | 'created_at' | 'updated_at'>
): Promise<PermintaanLembur> {
  const targets = input.pegawai_list ?? []
  if (targets.length === 0) {
    throw new Error('Pilih minimal satu pegawai untuk permintaan lembur.')
  }

  const fullRows = targets.map((peg) => ({
    dari_jabatan: input.dari,
    nama_pengaju: input.penandatangan_nama,
    nip_pengaju: input.penandatangan_nip,
    pegawai_id: peg.id,
    tanggal_mulai: input.tanggal_mulai,
    tanggal_selesai: input.tanggal_selesai,
    tanggal_list: input.tanggal_list && input.tanggal_list.length > 0 ? input.tanggal_list : null,
    kegiatan: input.kegiatan,
    alasan: input.alasan,
    tanggal_form: input.tanggal_form,
    kode_akun: input.kode_akun || BPS_INFO.defaultKodeAkun,
  }))

  let { data, error } = await supabase.from('permintaan_lembur').insert(fullRows).select('*')

  // Fallback if optional migration columns (tanggal_list, kode_akun) not yet added
  if (error && error.message.toLowerCase().includes('column')) {
    const basicRows = targets.map((peg) => ({
      dari_jabatan: input.dari,
      nama_pengaju: input.penandatangan_nama,
      nip_pengaju: input.penandatangan_nip,
      pegawai_id: peg.id,
      tanggal_mulai: input.tanggal_mulai,
      tanggal_selesai: input.tanggal_selesai,
      kegiatan: input.kegiatan,
      alasan: input.alasan,
      tanggal_form: input.tanggal_form,
    }))
    const retry = await supabase.from('permintaan_lembur').insert(basicRows).select('*')
    data = retry.data
    error = retry.error
  }

  if (error) {
    if (error.code === '23503') {
      throw new Error(
        'Foreign key permintaan_lembur masih merujuk ke tabel lama. Jalankan file supabase/migrate_sijalur_to_sikuansing.sql di Supabase SQL Editor terlebih dahulu.'
      )
    }
    throw new Error(`Gagal menyimpan permintaan lembur: ${error.message}`)
  }

  const pegawaiMap = await getAllPegawaiMap()
  const first = hydratePermintaan((data?.[0] ?? {}) as Record<string, unknown>, pegawaiMap)
  return {
    ...first,
    pegawai_list: input.pegawai_list,
    tanggal_list: input.tanggal_list,
    kode_akun: input.kode_akun || BPS_INFO.defaultKodeAkun,
  }
}

export async function updatePermintaanLemburInDb(
  id: string,
  patch: Partial<
    Pick<PermintaanLembur, 'status' | 'catatan_admin' | 'nomor_spkl' | 'tanggal_spkl' | 'kode_akun'>
  >
): Promise<PermintaanLembur> {
  const basePatch: Record<string, unknown> = {}
  if (patch.nomor_spkl !== undefined) basePatch.nomor_spkl = patch.nomor_spkl
  if (patch.tanggal_spkl !== undefined) basePatch.tanggal_spkl = patch.tanggal_spkl
  if (patch.catatan_admin !== undefined) basePatch.catatan_admin = patch.catatan_admin
  if (patch.kode_akun !== undefined) basePatch.kode_akun = patch.kode_akun

  const statusCandidates: string[] = []
  if (patch.status === 'disetujui') statusCandidates.push('disetujui', 'Disetujui', 'approved')
  else if (patch.status === 'ditolak') statusCandidates.push('ditolak', 'Ditolak', 'rejected')
  else if (patch.status === 'menunggu') statusCandidates.push('menunggu', 'pending', 'Menunggu', 'Pending')

  const tryUpdate = async (payload: Record<string, unknown>) => {
    let res = await supabase
      .from('permintaan_lembur')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single()

    if (res.error && res.error.message.toLowerCase().includes('column')) {
      const stripped = { ...payload }
      delete stripped.catatan_admin
      delete stripped.kode_akun
      res = await supabase
        .from('permintaan_lembur')
        .update(stripped)
        .eq('id', id)
        .select('*')
        .single()
    }
    return res
  }

  const pegawaiMap = await getAllPegawaiMap()

  if (statusCandidates.length === 0) {
    const { data, error } = await tryUpdate(basePatch)
    if (error) throw new Error(`Gagal memperbarui permintaan lembur: ${error.message}`)
    return hydratePermintaan(data as Record<string, unknown>, pegawaiMap)
  }

  let lastErr = 'Gagal memperbarui status.'
  for (const statusValue of statusCandidates) {
    const { data, error } = await tryUpdate({ ...basePatch, status: statusValue })
    if (!error && data) {
      return hydratePermintaan(data as Record<string, unknown>, pegawaiMap)
    }
    lastErr = error?.message ?? lastErr
    if (!lastErr.toLowerCase().includes('check constraint')) {
      throw new Error(`Gagal memperbarui permintaan lembur: ${lastErr}`)
    }
  }
  throw new Error(`Gagal memperbarui permintaan lembur: ${lastErr}`)
}

export async function deletePermintaanLemburInDb(id: string): Promise<void> {
  const { error } = await supabase
    .from('permintaan_lembur')
    .delete()
    .eq('id', id)
  if (error) throw new Error(`Gagal menghapus permintaan lembur: ${error.message}`)
}

/* ============================================================================
   LAPORAN LEMBUR (`laporan_lembur`) & STORAGE (`dokumentasi-lembur`)
   ============================================================================ */

function hydrateLaporan(
  row: Record<string, unknown>,
  pegawaiMap: Map<string, Pegawai>
): LaporanLembur {
  const pegawaiId = row.pegawai_id ? String(row.pegawai_id) : ''
  const matched = pegawaiId ? pegawaiMap.get(pegawaiId) : undefined

  const jamDatang = normalizeTimeWIB(row.jam_datang) ?? ''
  const jamPulang = normalizeTimeWIB(row.jam_pulang)
  const jumlahJam = Number(row.total_jam_efektif ?? row.jumlah_jam ?? 0) || 0
  const potonganMenit =
    row.potongan_istirahat_menit !== undefined
      ? Number(row.potongan_istirahat_menit) || 0
      : Math.round((Number(row.potongan_istirahat_jam ?? 0) || 0) * 60)
  const uraian = String(row.uraian_kegiatan ?? '')
  const output = String(row.output_dicapai ?? '')
  const parsedSlots = parseKegiatanSlots(uraian, output)
  const fotos = safeJsonArray<string>(row.foto_dokumentasi ?? row.foto_urls).filter(Boolean)

  const inferredStatus: 'berlangsung' | 'selesai' =
    row.status === 'selesai' || row.status === 'berlangsung'
      ? row.status
      : jamPulang && (uraian.length > 0 || jumlahJam > 0)
        ? 'selesai'
        : 'berlangsung'

  return {
    id: String(row.id ?? ''),
    pegawai_id: pegawaiId,
    nama_pegawai: String(row.nama_pegawai ?? matched?.nama ?? 'Pegawai (Migrasi Diperlukan)'),
    nip_pegawai: String(row.nip_pegawai ?? matched?.nip ?? '-'),
    golongan: String(row.golongan ?? matched?.golongan ?? '-'),
    jabatan: String(row.jabatan ?? matched?.jabatan ?? '-'),
    status_kepegawaian: normalizeStatusKepegawaian(
      row.status_kepegawaian ?? matched?.status_kepegawaian
    ),
    tanggal: String(row.tanggal_lembur ?? row.tanggal ?? ''),
    jam_datang: jamDatang,
    jam_pulang: jamPulang,
    potongan_istirahat_menit: potonganMenit,
    durasi_menit: Number(row.durasi_menit ?? Math.round(jumlahJam * 60)) || 0,
    jumlah_jam: jumlahJam,
    kode_akun: String(row.kode_akun ?? BPS_INFO.defaultKodeAkun),
    uraian_kegiatan: uraian,
    output_dicapai: output,
    rincian_kegiatan: parsedSlots.length > 0 ? parsedSlots : undefined,
    foto_urls: fotos,
    status: inferredStatus,
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  }
}

export async function listLaporanLemburFromDb(
  filters?: { tanggal?: string; status_kepegawaian?: StatusKepegawaian },
  pegawaiMapOverride?: Map<string, Pegawai>
): Promise<LaporanLembur[]> {
  let query = supabase
    .from('laporan_lembur')
    .select('*')
    .order('tanggal_lembur', { ascending: false })
    .order('created_at', { ascending: false })

  if (filters?.tanggal) {
    query = query.eq('tanggal_lembur', filters.tanggal)
  }

  const [pegawaiMap, res] = await Promise.all([
    pegawaiMapOverride ? Promise.resolve(pegawaiMapOverride) : getAllPegawaiMap(),
    query,
  ])

  if (res.error) throw new Error(`Gagal memuat laporan lembur: ${res.error.message}`)
  let items = (res.data ?? []).map((row) =>
    hydrateLaporan(row as Record<string, unknown>, pegawaiMap)
  )
  if (filters?.status_kepegawaian) {
    items = items.filter((i) => i.status_kepegawaian === filters.status_kepegawaian)
  }
  return items
}

export async function createLaporanLemburInDb(
  input: Omit<LaporanLembur, 'id' | 'created_at' | 'updated_at'>
): Promise<LaporanLembur> {
  const buildRow = (asTimestamp: boolean) => ({
    pegawai_id: input.pegawai_id,
    tanggal_lembur: input.tanggal,
    jam_datang: asTimestamp ? `${input.tanggal}T${input.jam_datang}:00+07:00` : input.jam_datang,
    jam_pulang: input.jam_pulang
      ? asTimestamp
        ? `${input.tanggal}T${input.jam_pulang}:00+07:00`
        : input.jam_pulang
      : null,
    potongan_istirahat_jam: Math.round((input.potongan_istirahat_menit / 60) * 100) / 100,
    total_jam_efektif: input.jumlah_jam,
    kode_akun: input.kode_akun || BPS_INFO.defaultKodeAkun,
    uraian_kegiatan: input.uraian_kegiatan ?? '',
    output_dicapai: input.output_dicapai ?? '',
    foto_dokumentasi: input.foto_urls ?? [],
  })

  // Existing table uses TIMESTAMPTZ, so insert ISO +07:00 first
  let { data, error } = await supabase
    .from('laporan_lembur')
    .insert(buildRow(true))
    .select('*')
    .single()

  if (error && error.message.toLowerCase().includes('time')) {
    const retry = await supabase
      .from('laporan_lembur')
      .insert(buildRow(false))
      .select('*')
      .single()
    data = retry.data
    error = retry.error
  }

  if (error) {
    if (error.code === '23503') {
      throw new Error(
        'Foreign key laporan_lembur masih merujuk ke tabel lama. Jalankan file supabase/migrate_sijalur_to_sikuansing.sql di Supabase SQL Editor terlebih dahulu.'
      )
    }
    throw new Error(`Gagal menyimpan absensi/laporan lembur: ${error.message}`)
  }

  const pegawaiMap = await getAllPegawaiMap()
  return hydrateLaporan(data as Record<string, unknown>, pegawaiMap)
}

export async function updateLaporanLemburInDb(
  id: string,
  patch: Partial<Omit<LaporanLembur, 'id' | 'created_at'>>
): Promise<LaporanLembur> {
  const { data: current } = await supabase
    .from('laporan_lembur')
    .select('tanggal_lembur')
    .eq('id', id)
    .maybeSingle()

  const tanggalRef = patch.tanggal ?? current?.tanggal_lembur ?? new Date().toISOString().slice(0, 10)

  const buildPatch = (asTimestamp: boolean) => {
    const mapped: Record<string, unknown> = {}
    if (patch.tanggal !== undefined) mapped.tanggal_lembur = patch.tanggal
    if (patch.jam_datang !== undefined) {
      mapped.jam_datang = asTimestamp
        ? `${tanggalRef}T${patch.jam_datang}:00+07:00`
        : patch.jam_datang
    }
    if (patch.jam_pulang !== undefined) {
      mapped.jam_pulang = patch.jam_pulang
        ? asTimestamp
          ? `${tanggalRef}T${patch.jam_pulang}:00+07:00`
          : patch.jam_pulang
        : null
    }
    if (patch.potongan_istirahat_menit !== undefined) {
      mapped.potongan_istirahat_jam =
        Math.round((patch.potongan_istirahat_menit / 60) * 100) / 100
    }
    if (patch.jumlah_jam !== undefined) mapped.total_jam_efektif = patch.jumlah_jam
    if (patch.kode_akun !== undefined) mapped.kode_akun = patch.kode_akun
    if (patch.uraian_kegiatan !== undefined) mapped.uraian_kegiatan = patch.uraian_kegiatan
    if (patch.output_dicapai !== undefined) mapped.output_dicapai = patch.output_dicapai
    if (patch.foto_urls !== undefined) mapped.foto_dokumentasi = patch.foto_urls
    return mapped
  }

  let { data, error } = await supabase
    .from('laporan_lembur')
    .update(buildPatch(true))
    .eq('id', id)
    .select('*')
    .single()

  if (error && error.message.toLowerCase().includes('time')) {
    const retry = await supabase
      .from('laporan_lembur')
      .update(buildPatch(false))
      .eq('id', id)
      .select('*')
      .single()
    data = retry.data
    error = retry.error
  }

  if (error) throw new Error(`Gagal memperbarui laporan lembur: ${error.message}`)
  const pegawaiMap = await getAllPegawaiMap()
  return hydrateLaporan(data as Record<string, unknown>, pegawaiMap)
}

export async function deleteLaporanLemburInDb(
  id: string,
  fotoUrls: string[] = []
): Promise<number> {
  // Also fetch stored foto_dokumentasi from DB in case caller didn't pass all URLs
  const { data: row } = await supabase
    .from('laporan_lembur')
    .select('foto_dokumentasi')
    .eq('id', id)
    .maybeSingle()

  const allUrls = Array.from(
    new Set([...fotoUrls, ...safeJsonArray<string>(row?.foto_dokumentasi)])
  )
  const storagePaths = allUrls
    .map(extractStoragePathFromPublicUrl)
    .filter((p): p is string => Boolean(p))

  const { error } = await supabase.from('laporan_lembur').delete().eq('id', id)
  if (error) throw new Error(`Gagal menghapus laporan lembur: ${error.message}`)

  let deletedPhotos = 0
  if (storagePaths.length > 0) {
    try {
      const { data: removed, error: storageErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove(storagePaths)
      if (storageErr) {
        console.warn('Pembersihan foto dokumentasi gagal (row DB sudah terhapus):', storageErr.message)
      } else {
        deletedPhotos = removed?.length ?? storagePaths.length
      }
    } catch (storageEx) {
      console.warn('Gagal menghapus file storage:', storageEx)
    }
  }

  return deletedPhotos
}

export async function uploadDokumentasiFotoInStorage(
  buffer: Buffer,
  contentType: string,
  pegawaiNip: string
): Promise<string> {
  const cleanNip = pegawaiNip.replace(/\D/g, '') || 'pegawai'
  const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg'
  const filePath = `${cleanNip}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(filePath, buffer, {
    contentType,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) {
    throw new Error(`Gagal mengunggah foto ke bucket ${STORAGE_BUCKET}: ${error.message}`)
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath)
  return data.publicUrl
}

/* ============================================================================
   ARSIP SPTPL (`sptpl_arsip`)
   ============================================================================ */

function hydrateSptpl(row: Record<string, unknown>): SptplArsip {
  const entries = safeJsonArray<SptplPegawaiEntry>(row.daftar_pegawai)
  return {
    id: String(row.id ?? ''),
    nomor_surat: String(row.nomor_surat ?? ''),
    tanggal_surat: String(row.tanggal_surat ?? ''),
    tanggal_lembur: String(row.tanggal_lembur ?? ''),
    kategori: normalizeStatusKepegawaian(row.kategori),
    daftar_pegawai: entries,
    total_pegawai: Number(row.total_pegawai ?? entries.length) || 0,
    total_jam: Number(row.total_jam ?? 0) || 0,
    created_by: row.created_by ? String(row.created_by) : null,
    created_at: String(row.created_at ?? new Date().toISOString()),
  }
}

export async function listSptplArsipFromDb(): Promise<SptplArsip[]> {
  const { data, error } = await supabase
    .from('sptpl_arsip')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw new Error(`Gagal memuat arsip SPTPL: ${error.message}`)
  return (data ?? []).map((row) => hydrateSptpl(row as Record<string, unknown>))
}

export async function createSptplArsipInDb(
  input: Omit<SptplArsip, 'id' | 'created_at'>
): Promise<SptplArsip> {
  const kategoriCandidates =
    input.kategori === 'PPPK' ? ['PPPK', 'SPTPL PPPK'] : ['PNS', 'SPTPL PNS']

  let lastErr = 'Gagal menyimpan arsip SPTPL.'
  for (const kat of kategoriCandidates) {
    const fullPayload = {
      nomor_surat: input.nomor_surat,
      tanggal_surat: input.tanggal_surat,
      tanggal_lembur: input.tanggal_lembur,
      kategori: kat,
      daftar_pegawai: input.daftar_pegawai ?? [],
      total_pegawai: input.total_pegawai ?? 0,
      total_jam: input.total_jam ?? 0,
      created_by: input.created_by ?? null,
    }
    let res = await supabase.from('sptpl_arsip').insert(fullPayload).select('*').single()

    if (res.error && res.error.message.toLowerCase().includes('column')) {
      res = await supabase
        .from('sptpl_arsip')
        .insert({
          nomor_surat: input.nomor_surat,
          tanggal_surat: input.tanggal_surat,
          tanggal_lembur: input.tanggal_lembur,
          kategori: kat,
        })
        .select('*')
        .single()
    }

    if (!res.error && res.data) {
      const hydrated = hydrateSptpl(res.data as Record<string, unknown>)
      return {
        ...hydrated,
        daftar_pegawai: input.daftar_pegawai,
        total_pegawai: input.total_pegawai,
        total_jam: input.total_jam,
      }
    }
    lastErr = res.error?.message ?? lastErr
    if (!lastErr.toLowerCase().includes('check constraint')) {
      throw new Error(`Gagal menyimpan arsip SPTPL: ${lastErr}`)
    }
  }
  throw new Error(`Gagal menyimpan arsip SPTPL: ${lastErr}`)
}

export async function deleteSptplArsipInDb(id: string): Promise<void> {
  const { error } = await supabase.from('sptpl_arsip').delete().eq('id', id)
  if (error) throw new Error(`Gagal menghapus arsip SPTPL: ${error.message}`)
}
