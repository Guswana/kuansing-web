import { NextResponse } from 'next/server'
import { deletePermintaanLemburInDb, updatePermintaanLemburInDb } from '@/lib/sijalur/db'
import { getSijalurSession } from '@/lib/sijalur/session'
import type { PermintaanLembur } from '@/types/sijalur'

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSijalurSession()
    if (!session?.adminUser) {
      return NextResponse.json(
        { error: 'Hanya Admin SIJALUR yang dapat memproses permintaan lembur.' },
        { status: 403 }
      )
    }
    const { id } = await context.params
    const patch = (await request.json()) as Partial<
      Pick<PermintaanLembur, 'status' | 'catatan_admin' | 'nomor_spkl' | 'tanggal_spkl' | 'kode_akun'>
    >
    const updated = await updatePermintaanLemburInDb(id, patch)
    return NextResponse.json({ data: updated })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memperbarui permintaan lembur.' },
      { status: 400 }
    )
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSijalurSession()
    if (!session) {
      return NextResponse.json(
        {
          error:
            'Sesi SIJALUR Anda telah berakhir atau digantikan sesi lain. Muat ulang halaman lalu masuk kembali.',
        },
        { status: 401 }
      )
    }
    if (!session.adminUser) {
      return NextResponse.json(
        { error: 'Hanya Admin SIJALUR yang dapat menghapus permintaan lembur.' },
        { status: 403 }
      )
    }
    const { id } = await context.params
    await deletePermintaanLemburInDb(id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menghapus permintaan lembur.' },
      { status: 400 }
    )
  }
}
