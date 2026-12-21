import { NextResponse } from 'next/server'
import {
  getAllPegawaiMap,
  listLaporanLemburFromDb,
  listPegawai,
  listPermintaanLemburFromDb,
  listSptplArsipFromDb,
} from '@/lib/sijalur/db'
import { getSijalurSession } from '@/lib/sijalur/session'

export async function GET() {
  try {
    const [session, activePegawai] = await Promise.all([
      getSijalurSession(),
      listPegawai({ onlyWithSijalurAccess: true }),
    ])

    // Before login, return employee directory for Pegawai login selector only
    if (!session) {
      return NextResponse.json({
        authenticated: false,
        pegawai: activePegawai,
        permintaan: [],
        laporan: [],
        sptpl: [],
      })
    }

    // For Admin, show all active pegawai in Master Pegawai management
    const [pegawaiForView, allPegawaiMap] = await Promise.all([
      session.adminUser ? listPegawai({ onlyWithSijalurAccess: false }) : Promise.resolve(activePegawai),
      getAllPegawaiMap(),
    ])

    const [permintaan, laporan, sptpl] = await Promise.all([
      listPermintaanLemburFromDb(allPegawaiMap),
      listLaporanLemburFromDb(undefined, allPegawaiMap),
      listSptplArsipFromDb(),
    ])

    return NextResponse.json(
      {
        authenticated: true,
        pegawai: pegawaiForView,
        permintaan,
        laporan,
        sptpl,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat data SIJALUR dari Supabase.' },
      { status: 500 }
    )
  }
}
