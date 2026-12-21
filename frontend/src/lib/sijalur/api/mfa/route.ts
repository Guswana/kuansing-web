import { NextResponse } from 'next/server'
import {
  listAdminAccountsMfaFromDb,
  listPegawaiMfaStatusFromDb,
  resetAllPegawaiAuthenticatorsInDb,
  resetUserAuthenticatorInDb,
} from '@/lib/sijalur/db'
import {
  destroySijalurSession,
  getSijalurSession,
  revokeActiveSessionsForUser,
} from '@/lib/sijalur/session'

export async function GET(request: Request) {
  try {
    const session = await getSijalurSession()
    if (!session?.adminUser) {
      return NextResponse.json(
        { error: 'Hanya Admin SIJALUR yang dapat melihat status 2FA.' },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const scope = searchParams.get('scope') ?? 'pegawai'

    if (scope === 'admins') {
      if (!session.adminUser.isSuperAdmin) {
        return NextResponse.json(
          { error: 'Fitur daftar akun Admin khusus untuk Admin Hub / Admin Aplikasi SIJALUR.' },
          { status: 403 }
        )
      }
      const admins = await listAdminAccountsMfaFromDb()
      return NextResponse.json({ data: admins })
    }

    const statusMap = await listPegawaiMfaStatusFromDb()
    return NextResponse.json({ data: statusMap })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat status 2FA.' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSijalurSession()
    if (!session?.adminUser) {
      return NextResponse.json(
        { error: 'Hanya Admin SIJALUR yang dapat mereset Google Authenticator.' },
        { status: 403 }
      )
    }

    const body = (await request.json()) as {
      action?: 'reset_pegawai' | 'reset_own_admin' | 'reset_admin' | 'reset_all_pegawai'
      userId?: string
    }

    switch (body.action) {
      case 'reset_pegawai': {
        if (!body.userId) {
          return NextResponse.json({ error: 'ID pegawai wajib diisi.' }, { status: 400 })
        }
        await resetUserAuthenticatorInDb(body.userId)
        if (body.userId !== session.userId) {
          await revokeActiveSessionsForUser(body.userId)
        }
        return NextResponse.json({ ok: true })
      }

      case 'reset_own_admin': {
        if (!session.adminUser.hasOwnTotp) {
          return NextResponse.json(
            {
              error:
                'Akun Admin Aplikasi / Admin Hub menggunakan kredensial pusat SIKUANSING dan tidak terkunci 2FA TOTP.',
            },
            { status: 400 }
          )
        }
        await resetUserAuthenticatorInDb(session.userId)
        await destroySijalurSession()
        return NextResponse.json({ ok: true })
      }

      case 'reset_admin': {
        if (!session.adminUser.isSuperAdmin) {
          return NextResponse.json(
            { error: 'Hanya Admin Hub / Admin Aplikasi SIJALUR yang dapat mereset 2FA Admin lain.' },
            { status: 403 }
          )
        }
        if (!body.userId) {
          return NextResponse.json({ error: 'ID akun Admin wajib diisi.' }, { status: 400 })
        }
        await resetUserAuthenticatorInDb(body.userId)
        if (body.userId !== session.userId) {
          await revokeActiveSessionsForUser(body.userId)
        }
        return NextResponse.json({ ok: true })
      }

      case 'reset_all_pegawai': {
        if (!session.adminUser.isSuperAdmin) {
          return NextResponse.json(
            { error: 'Hanya Admin Hub / Admin Aplikasi SIJALUR yang dapat mereset massal 2FA.' },
            { status: 403 }
          )
        }
        const deleted = await resetAllPegawaiAuthenticatorsInDb()
        return NextResponse.json({ ok: true, deleted })
      }

      default:
        return NextResponse.json({ error: 'Aksi reset 2FA tidak dikenali.' }, { status: 400 })
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal mereset Google Authenticator.' },
      { status: 500 }
    )
  }
}
