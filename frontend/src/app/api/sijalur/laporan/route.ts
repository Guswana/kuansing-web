import { NextResponse } from 'next/server'
import { createLaporanLemburInDb, listLaporanLemburFromDb } from '@/lib/sijalur/db'
import { getSijalurSession } from '@/lib/sijalur/session'
import type { LaporanLembur, StatusKepegawaian } from '@/types/sijalur'

export async function GET(request: Request) {
  try {
    const session = await getSijalurSession()
    if (!session) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
    }
    const { searchParams } = new URL(request.url)
    const tanggal = searchParams.get('tanggal') ?? undefined
    const statusParam = searchParams.get('status_kepegawaian')
    const statusKepegawaian: StatusKepegawaian | undefined =
      statusParam === 'PNS' || statusParam === 'PPPK' ? statusParam : undefined

    const list = await listLaporanLemburFromDb({
      tanggal,
      status_kepegawaian: statusKepegawaian,
    })
    return NextResponse.json({ data: list })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat laporan lembur.' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSijalurSession()
    if (!session) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
    }

    const body = (await request.json()) as Omit<
      LaporanLembur,
      'id' | 'created_at' | 'updated_at'
    >

    // Pegawai non-admin hanya boleh membuat absensi untuk dirinya sendiri
    if (!session.adminUser && session.pegawai && body.pegawai_id !== session.pegawai.id) {
      return NextResponse.json(
        { error: 'Anda hanya dapat mencatat absensi lembur atas nama Anda sendiri.' },
        { status: 403 }
      )
    }

    const created = await createLaporanLemburInDb(body)
    return NextResponse.json({ data: created }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menyimpan laporan lembur.' },
      { status: 400 }
    )
  }
}
