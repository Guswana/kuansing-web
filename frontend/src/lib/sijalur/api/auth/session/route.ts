import { NextResponse } from 'next/server'
import {
  getPendingAdminUserId,
  getSijalurSession,
} from '@/lib/sijalur/session'
import {
  beginPegawaiAuthenticator,
  getPegawaiById,
} from '@/lib/sijalur/db'
import { buildOtpAuthUri, generateQrDataUrl } from '@/lib/sijalur/totp'
import type { AdminMfaChallengeState, AdminUser } from '@/types/sijalur'

export async function GET() {
  try {
    const session = await getSijalurSession()
    if (session) {
      return NextResponse.json({
        verifiedAdmin: session.adminUser,
        loggedInPegawai: session.pegawai,
        pendingMfa: null,
      })
    }

    const pendingUserId = await getPendingAdminUserId()
    if (pendingUserId) {
      const peg = await getPegawaiById(pendingUserId)
      if (peg && peg.is_active && peg.is_admin_sijalur) {
        const begin = await beginPegawaiAuthenticator(peg.id)
        const adminUser: AdminUser = {
          id: peg.id,
          email: `${peg.nama} (${peg.user_name ?? ''})`,
          username: peg.user_name,
          role: 'pegawai',
          isSuperAdmin: false,
          hasOwnTotp: true,
        }
        let pendingMfa: AdminMfaChallengeState
        if (begin.enrolled) {
          pendingMfa = {
            status: 'needs_verify',
            adminUser,
            factorId: peg.id,
          }
        } else {
          const secret = begin.secret ?? ''
          const otpauthUri = buildOtpAuthUri(peg.nama, secret)
          const qrCodeDataUrl = await generateQrDataUrl(otpauthUri)
          pendingMfa = {
            status: 'needs_enroll',
            adminUser,
            factorId: peg.id,
            secret,
            otpauthUri,
            qrCodeDataUrl,
          }
        }
        return NextResponse.json({
          verifiedAdmin: null,
          loggedInPegawai: null,
          pendingMfa,
        })
      }
    }

    return NextResponse.json({
      verifiedAdmin: null,
      loggedInPegawai: null,
      pendingMfa: null,
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memeriksa sesi SIJALUR.' },
      { status: 500 }
    )
  }
}
