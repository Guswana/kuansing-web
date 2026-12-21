import { NextResponse } from 'next/server'
import { createPegawaiInSikuansing, listPegawai } from '@/lib/sijalur/db'
import { getSijalurSession } from '@/lib/sijalur/session'
import type { StatusKepegawaian } from '@/types/sijalur'

export async function GET() {
  try {
    const session = await getSijalurSession()
    const pegawai = await listPegawai({ onlyWithSijalurAccess: !session?.adminUser })
    return NextResponse.json({ data: pegawai })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat master pegawai.' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSijalurSession()
    if (!session?.adminUser) {
      return NextResponse.json(
        { error: 'Hanya Admin SIJALUR yang dapat menambahkan pegawai.' },
        { status: 403 }
      )
    }

    const body = (await request.json()) as {
      nama?: string
      nip?: string
      golongan?: string
      jabatan?: string
      pangkat?: string
      status_kepegawaian?: StatusKepegawaian
      is_pimpinan?: boolean
    }

    if (!body.nama?.trim() || !body.nip?.trim() || !body.golongan?.trim() || !body.jabatan?.trim()) {
      return NextResponse.json(
        { error: 'Nama, NIP, Golongan, dan Jabatan wajib diisi.' },
        { status: 400 }
      )
    }

    const created = await createPegawaiInSikuansing({
      nama: body.nama,
      nip: body.nip,
      golongan: body.golongan,
      jabatan: body.jabatan,
      pangkat: body.pangkat,
      status_kepegawaian: body.status_kepegawaian === 'PPPK' ? 'PPPK' : 'PNS',
      is_pimpinan: Boolean(body.is_pimpinan),
    })

    return NextResponse.json({ data: created }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menambah data pegawai.' },
      { status: 400 }
    )
  }
}
