import type {
  AdminAccountMfaInfo,
  AdminSessionStatus,
  AdminStep1Result,
  AdminUser,
  LaporanLembur,
  Pegawai,
  PegawaiMfaBeginResult,
  PegawaiMfaStatus,
  PegawaiMfaVerifyResult,
  PermintaanLembur,
  SptplArsip,
  StatusKepegawaian,
} from '@/types/sijalur'

import { invokeSijalurAction } from '@/lib/sijalur/actions'

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const method = init?.method ?? 'GET'
  let payload: Record<string, unknown> | FormData | null | undefined

  if (init?.body instanceof FormData) {
    payload = init.body
  } else if (typeof init?.body === 'string') {
    try {
      payload = JSON.parse(init.body) as Record<string, unknown>
    } catch {
      throw new Error('Format data permintaan SIJALUR tidak valid.')
    }
  }

  const result = await invokeSijalurAction(url, method, payload)
  const data = result.data as T & { error?: string }
  if (result.status < 200 || result.status >= 300) {
    throw new Error(data?.error || `Permintaan SIJALUR gagal (HTTP ${result.status}).`)
  }
  return data
}

/**
 * Compress photo client-side before upload (max 960px, JPEG 0.68 -> ~50-80 KB/photo).
 */
async function compressImageFile(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Berkas bukan gambar yang valid.'))
      img.onload = () => {
        const maxDim = 960
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan gambar.'))
          return
        }
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, width, height)
        ctx.drawImage(img, 0, 0, width, height)
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Gagal mengompresi gambar.'))
              return
            }
            resolve(blob)
          },
          'image/jpeg',
          0.68
        )
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

export interface SijalurBootstrapPayload {
  authenticated: boolean
  pegawai: Pegawai[]
  permintaan: PermintaanLembur[]
  laporan: LaporanLembur[]
  sptpl: SptplArsip[]
}

export const repository = {
  isLiveSupabase(): boolean {
    return true
  },

  async fetchBootstrap(): Promise<SijalurBootstrapPayload> {
    return apiJson<SijalurBootstrapPayload>('/api/sijalur/bootstrap', { cache: 'no-store' })
  },

  /* =========================================================================
     AUTH & SESSION (SIKUANSING `users` + `user_sessions` + `session_logs`)
     ========================================================================= */
  async getSessionStatus(): Promise<AdminSessionStatus> {
    return apiJson<AdminSessionStatus>('/api/sijalur/auth/session', { cache: 'no-store' })
  },

  async signInAdminStep1(username: string, password: string): Promise<AdminStep1Result> {
    return apiJson<AdminStep1Result>('/api/sijalur/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
  },

  async verifyAdminTotp(
    _factorId: string,
    code: string
  ): Promise<{ adminUser: AdminUser; pegawai?: Pegawai | null; newlyEnrolled?: boolean }> {
    return apiJson<{ adminUser: AdminUser; pegawai?: Pegawai | null; newlyEnrolled?: boolean }>(
      '/api/sijalur/auth/admin/verify',
      {
        method: 'POST',
        body: JSON.stringify({ code }),
      }
    )
  },

  async signOut(): Promise<void> {
    await apiJson('/api/sijalur/auth/logout', { method: 'POST' })
  },

  async signOutAdmin(): Promise<void> {
    await apiJson('/api/sijalur/auth/logout', { method: 'POST' })
  },

  async beginPegawaiTotp(pegawai: Pegawai, nipInput: string): Promise<PegawaiMfaBeginResult> {
    return apiJson<PegawaiMfaBeginResult>('/api/sijalur/auth/pegawai/begin', {
      method: 'POST',
      body: JSON.stringify({ pegawaiId: pegawai.id, nip: nipInput }),
    })
  },

  async verifyPegawaiTotp(
    pegawaiId: string,
    nipInput: string,
    code: string
  ): Promise<PegawaiMfaVerifyResult> {
    return apiJson<PegawaiMfaVerifyResult>('/api/sijalur/auth/pegawai/verify', {
      method: 'POST',
      body: JSON.stringify({ pegawaiId, nip: nipInput, code }),
    })
  },

  /* =========================================================================
     GOOGLE AUTHENTICATOR MANAGEMENT (`user_pegawai_authenticator`)
     ========================================================================= */
  async listPegawaiMfaStatus(): Promise<Record<string, PegawaiMfaStatus>> {
    const res = await apiJson<{ data: Record<string, PegawaiMfaStatus> }>(
      '/api/sijalur/mfa?scope=pegawai',
      { cache: 'no-store' }
    )
    return res.data ?? {}
  },

  async listAdminAccountsMfa(): Promise<AdminAccountMfaInfo[]> {
    const res = await apiJson<{ data: AdminAccountMfaInfo[] }>('/api/sijalur/mfa?scope=admins', {
      cache: 'no-store',
    })
    return res.data ?? []
  },

  async resetPegawaiTotp(pegawaiId: string): Promise<void> {
    await apiJson('/api/sijalur/mfa', {
      method: 'POST',
      body: JSON.stringify({ action: 'reset_pegawai', userId: pegawaiId }),
    })
  },

  async resetOwnAdminTotp(): Promise<void> {
    await apiJson('/api/sijalur/mfa', {
      method: 'POST',
      body: JSON.stringify({ action: 'reset_own_admin' }),
    })
  },

  async resetAdminAccountMfa(userId: string): Promise<void> {
    await apiJson('/api/sijalur/mfa', {
      method: 'POST',
      body: JSON.stringify({ action: 'reset_admin', userId }),
    })
  },

  async resetAllPegawaiTotp(): Promise<number> {
    const res = await apiJson<{ deleted?: number }>('/api/sijalur/mfa', {
      method: 'POST',
      body: JSON.stringify({ action: 'reset_all_pegawai' }),
    })
    return Number(res.deleted ?? 0)
  },

  /* =========================================================================
     MASTER PEGAWAI (TERSINKRON KE SIKUANSING `users` + `user_pegawai`)
     ========================================================================= */
  async listPegawai(): Promise<Pegawai[]> {
    const res = await apiJson<{ data: Pegawai[] }>('/api/sijalur/pegawai', { cache: 'no-store' })
    return res.data ?? []
  },

  async createPegawai(input: Omit<Pegawai, 'id' | 'is_active' | 'created_at'>): Promise<Pegawai> {
    const res = await apiJson<{ data: Pegawai }>('/api/sijalur/pegawai', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return res.data
  },

  async updatePegawai(
    id: string,
    patch: Partial<
      Pick<
        Pegawai,
        'nama' | 'nip' | 'golongan' | 'jabatan' | 'pangkat' | 'status_kepegawaian' | 'is_pimpinan'
      >
    >
  ): Promise<Pegawai> {
    const res = await apiJson<{ data: Pegawai }>(`/api/sijalur/pegawai/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    })
    return res.data
  },

  async deletePegawai(id: string): Promise<{ mode?: 'deleted' | 'deactivated' }> {
    return apiJson<{ mode?: 'deleted' | 'deactivated' }>(
      `/api/sijalur/pegawai/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    )
  },

  /* =========================================================================
     PERMINTAAN LEMBUR (`permintaan_lembur`)
     ========================================================================= */
  async listPermintaanLembur(): Promise<PermintaanLembur[]> {
    const res = await apiJson<{ data: PermintaanLembur[] }>('/api/sijalur/permintaan', {
      cache: 'no-store',
    })
    return res.data ?? []
  },

  async createPermintaanLembur(
    input: Omit<PermintaanLembur, 'id' | 'status' | 'created_at' | 'updated_at'>
  ): Promise<PermintaanLembur> {
    const res = await apiJson<{ data: PermintaanLembur }>('/api/sijalur/permintaan', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return res.data
  },

  async updatePermintaanLembur(
    id: string,
    patch: Partial<
      Pick<PermintaanLembur, 'status' | 'catatan_admin' | 'nomor_spkl' | 'tanggal_spkl' | 'kode_akun'>
    >
  ): Promise<PermintaanLembur> {
    const res = await apiJson<{ data: PermintaanLembur }>(
      `/api/sijalur/permintaan/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }
    )
    return res.data
  },

  async deletePermintaanLembur(id: string): Promise<void> {
    await apiJson(`/api/sijalur/permintaan/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
  },

  /* =========================================================================
     LAPORAN LEMBUR (`laporan_lembur`) & UPLOAD FOTO
     ========================================================================= */
  async listLaporanLembur(filters?: {
    tanggal?: string
    status_kepegawaian?: StatusKepegawaian
  }): Promise<LaporanLembur[]> {
    const params = new URLSearchParams()
    if (filters?.tanggal) params.set('tanggal', filters.tanggal)
    if (filters?.status_kepegawaian) params.set('status_kepegawaian', filters.status_kepegawaian)
    const qs = params.toString()
    const res = await apiJson<{ data: LaporanLembur[] }>(
      `/api/sijalur/laporan${qs ? `?${qs}` : ''}`,
      { cache: 'no-store' }
    )
    return res.data ?? []
  },

  async createLaporanLembur(
    input: Omit<LaporanLembur, 'id' | 'created_at' | 'updated_at'>
  ): Promise<LaporanLembur> {
    const res = await apiJson<{ data: LaporanLembur }>('/api/sijalur/laporan', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return res.data
  },

  async updateLaporanLembur(
    id: string,
    patch: Partial<Omit<LaporanLembur, 'id' | 'created_at'>>
  ): Promise<LaporanLembur> {
    const res = await apiJson<{ data: LaporanLembur }>(
      `/api/sijalur/laporan/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }
    )
    return res.data
  },

  async deleteLaporanLembur(id: string, _fotoUrls: string[] = []): Promise<number> {
    void _fotoUrls
    const res = await apiJson<{ deletedPhotos?: number }>(
      `/api/sijalur/laporan/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
      }
    )
    return Number(res.deletedPhotos ?? 0)
  },

  async uploadDokumentasiFoto(file: File, pegawaiNip: string): Promise<string> {
    if (!file.type.startsWith('image/')) {
      throw new Error('Hanya file gambar (JPG, PNG, WEBP) yang diperbolehkan.')
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('Ukuran gambar melebihi batas 10 MB.')
    }

    const blob = await compressImageFile(file)
    const formData = new FormData()
    formData.append('file', new File([blob], 'dokumentasi.jpg', { type: 'image/jpeg' }))
    formData.append('pegawaiNip', pegawaiNip)

    const res = await apiJson<{ url: string }>('/api/sijalur/upload', {
      method: 'POST',
      body: formData,
    })
    return res.url
  },

  /* =========================================================================
     ARSIP SPTPL (`sptpl_arsip`)
     ========================================================================= */
  async listSptplArsip(): Promise<SptplArsip[]> {
    const res = await apiJson<{ data: SptplArsip[] }>('/api/sijalur/sptpl', { cache: 'no-store' })
    return res.data ?? []
  },

  async createSptplArsip(input: Omit<SptplArsip, 'id' | 'created_at'>): Promise<SptplArsip> {
    const res = await apiJson<{ data: SptplArsip }>('/api/sijalur/sptpl', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return res.data
  },

  async deleteSptplArsip(id: string): Promise<void> {
    await apiJson(`/api/sijalur/sptpl/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
  },
}
