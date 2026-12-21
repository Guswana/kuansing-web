import { NextResponse } from 'next/server'
import { getPegawaiById, verifyPegawaiAuthenticator } from '@/lib/sijalur/db'
import {
  clearPendingAdminCookie,
  createSijalurSession,
  getPendingAdminUserId,
} from '@/lib/sijalur/session'
import type { AdminUser } from '@/types/sijalur'

export async function POST(request: Request) {
  try {
    const pendingUserId = await getPendingAdminUserId()
    if (!pendingUserId) {
      return NextResponse.json(
        { error: 'Sesi verifikasi Admin sudah kedaluwarsa. Silakan masukkan username & sandi kembali.' },
        { status: 401 }
      )
    }

    const body = (await request.json()) as { code?: string }
    const code = String(body.code ?? '')

    const pegawai = await getPegawaiById(pendingUserId)
    if (!pegawai || !pegawai.is_active || !pegawai.is_admin_sijalur) {
      await clearPendingAdminCookie()
      return NextResponse.json(
        { error: 'Hak Admin SIJALUR untuk akun ini tidak lagi aktif.' },
        { status: 403 }
      )
    }

    const verify = await verifyPegawaiAuthenticator(pegawai.id, code)
    if (!verify.valid) {
      return NextResponse.json(
        { error: verify.error ?? 'Kode 6 digit Google Authenticator tidak valid.' },
        { status: 401 }
      )
    }

    await createSijalurSession(pegawai.id, 'admin')

    const adminUser: AdminUser = {
      id: pegawai.id,
      email: `${pegawai.nama} (${pegawai.user_name ?? ''})`,
      username: pegawai.user_name,
      role: 'pegawai',
      isSuperAdmin: false,
      hasOwnTotp: true,
    }

    return NextResponse.json({
      adminUser,
      pegawai: pegawai.can_access_sijalur ? pegawai : null,
      newlyEnrolled: Boolean(verify.newlyEnrolled),
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Verifikasi Google Authenticator Admin gagal.' },
      { status: 500 }
    )
  }
}
