import { NextResponse } from 'next/server'
import { beginPegawaiAuthenticator, getPegawaiById } from '@/lib/sijalur/db'
import { normalizeNip } from '@/lib/sijalur/overtime'
import { buildOtpAuthUri, generateQrDataUrl } from '@/lib/sijalur/totp'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { pegawaiId?: string; nip?: string }
    const pegawaiId = String(body.pegawaiId ?? '').trim()
    const cleanInputNip = normalizeNip(String(body.nip ?? ''))

    if (!pegawaiId || cleanInputNip.length < 8) {
      return NextResponse.json(
        { error: 'Pilih pegawai dan masukkan NIP 18 digit dengan benar.' },
        { status: 400 }
      )
    }

    const pegawai = await getPegawaiById(pegawaiId)
    if (!pegawai || !pegawai.is_active) {
      return NextResponse.json(
        { error: 'Data pegawai tidak ditemukan atau akun sedang nonaktif di SIKUANSING.' },
        { status: 404 }
      )
    }

    if (pegawai.can_access_sijalur === false) {
      return NextResponse.json(
        {
          error:
            'Akun Anda belum memiliki izin akses SIJALUR. Hubungi Admin Hub SIKUANSING untuk mengaktifkan izin aplikasi.',
        },
        { status: 403 }
      )
    }

    if (normalizeNip(pegawai.nip) !== cleanInputNip) {
      return NextResponse.json(
        { error: 'NIP tidak cocok dengan data pegawai yang dipilih.' },
        { status: 401 }
      )
    }

    const begin = await beginPegawaiAuthenticator(pegawai.id)
    if (begin.enrolled) {
      return NextResponse.json({
        enrolled: true,
        nama: pegawai.nama,
        nip: pegawai.nip,
      })
    }

    const secret = begin.secret ?? ''
    const otpauthUri = buildOtpAuthUri(pegawai.nama, secret)
    const qrCodeDataUrl = await generateQrDataUrl(otpauthUri)

    return NextResponse.json({
      enrolled: false,
      secret,
      otpauthUri,
      qrCodeDataUrl,
      nama: pegawai.nama,
      nip: pegawai.nip,
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memulai verifikasi Google Authenticator.' },
      { status: 500 }
    )
  }
}
