import { NextResponse } from 'next/server'
import {
  deleteOrDeactivatePegawaiInSikuansing,
  updatePegawaiInSikuansing,
} from '@/lib/sijalur/db'
import { getSijalurSession } from '@/lib/sijalur/session'
import type { Pegawai } from '@/types/sijalur'

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSijalurSession()
    if (!session?.adminUser) {
      return NextResponse.json(
        { error: 'Hanya Admin SIJALUR yang dapat mengubah data pegawai.' },
        { status: 403 }
      )
    }

    const { id } = await context.params
    const patch = (await request.json()) as Partial<
      Pick<
        Pegawai,
        'nama' | 'nip' | 'golongan' | 'jabatan' | 'pangkat' | 'status_kepegawaian' | 'is_pimpinan'
      >
    >

    const updated = await updatePegawaiInSikuansing(id, patch)
    return NextResponse.json({ data: updated })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memperbarui data pegawai.' },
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
        { error: 'Hanya Admin SIJALUR yang dapat menghapus data pegawai.' },
        { status: 403 }
      )
    }

    const { id } = await context.params
    const result = await deleteOrDeactivatePegawaiInSikuansing(id)
    return NextResponse.json({ ok: true, mode: result.mode })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menghapus data pegawai.' },
      { status: 400 }
    )
  }
}
