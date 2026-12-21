import { NextResponse } from 'next/server'
import { deleteSptplArsipInDb } from '@/lib/sijalur/db'
import { getSijalurSession } from '@/lib/sijalur/session'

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
        { error: 'Hanya Admin SIJALUR yang dapat menghapus arsip SPTPL.' },
        { status: 403 }
      )
    }

    const { id } = await context.params
    await deleteSptplArsipInDb(id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menghapus arsip SPTPL.' },
      { status: 400 }
    )
  }
}
