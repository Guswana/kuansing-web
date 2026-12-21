import { NextResponse } from 'next/server'
import { getPegawaiById, verifyPegawaiAuthenticator } from '@/lib/sijalur/db'
import { normalizeNip } from '@/lib/sijalur/overtime'
import { createSijalurSession } from '@/lib/sijalur/session'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      pegawaiId?: string
      nip?: string
      code?: string
    }
    const pegawaiId = String(body.pegawaiId ?? '').trim()
    const cleanInputNip = normalizeNip(String(body.nip ?? ''))
    const code = String(body.code ?? '')

    if (!pegawaiId || cleanInputNip.length < 8) {
      return NextResponse.json(
        { valid: false, error: 'Data pegawai atau NIP tidak valid.' },
        { status: 400 }
      )
    }

    const pegawai = await getPegawaiById(pegawaiId)
    if (!pegawai || !pegawai.is_active) {
      return NextResponse.json(
        { valid: false, error: 'Data pegawai tidak ditemukan atau nonaktif.' },
        { status: 404 }
      )
    }

    if (pegawai.can_access_sijalur === false) {
      return NextResponse.json(
        { valid: false, error: 'Izin akses SIJALUR untuk akun ini tidak aktif.' },
        { status: 403 }
      )
    }

    if (normalizeNip(pegawai.nip) !== cleanInputNip) {
      return NextResponse.json(
        { valid: false, error: 'Verifikasi NIP tidak valid.' },
        { status: 401 }
      )
    }

    const verify = await verifyPegawaiAuthenticator(pegawai.id, code)
    if (!verify.valid) {
      return NextResponse.json({ valid: false, error: verify.error }, { status: 200 })
    }

    await createSijalurSession(pegawai.id, 'pegawai')

    return NextResponse.json({
      valid: true,
      newlyEnrolled: Boolean(verify.newlyEnrolled),
      pegawai,
    })
  } catch (err) {
    return NextResponse.json(
      {
        valid: false,
        error: err instanceof Error ? err.message : 'Verifikasi Google Authenticator gagal.',
      },
      { status: 500 }
    )
  }
}
