import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase/server'
import { deleteLaporanLemburInDb, updateLaporanLemburInDb } from '@/lib/sijalur/db'
import { getSijalurSession } from '@/lib/sijalur/session'
import type { LaporanLembur } from '@/types/sijalur'

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSijalurSession()
    if (!session) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
    }

    const { id } = await context.params

    // Enforce ownership for regular employees (Admin can edit any report)
    if (!session.adminUser) {
      const { data: existing } = await supabase
        .from('laporan_lembur')
        .select('pegawai_id')
        .eq('id', id)
        .maybeSingle()

      if (!existing || existing.pegawai_id !== session.pegawai?.id) {
        return NextResponse.json(
          { error: 'Anda hanya dapat memperbarui laporan lembur milik Anda sendiri.' },
          { status: 403 }
        )
      }
    }

    const patch = (await request.json()) as Partial<Omit<LaporanLembur, 'id' | 'created_at'>>
    const updated = await updateLaporanLemburInDb(id, patch)
    return NextResponse.json({ data: updated })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memperbarui laporan lembur.' },
      { status: 400 }
    )
  }
}

export async function DELETE(
  request: Request,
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
        { error: 'Hanya Admin SIJALUR yang dapat menghapus laporan lembur.' },
        { status: 403 }
      )
    }

    const { id } = await context.params
    let fotoUrls: string[] = []
    try {
      const body = (await request.json()) as { fotoUrls?: string[] }
      if (Array.isArray(body?.fotoUrls)) fotoUrls = body.fotoUrls
    } catch {
      // Optional body — DB lookup handles stored foto_dokumentasi automatically
    }

    const deletedPhotos = await deleteLaporanLemburInDb(id, fotoUrls)
    return NextResponse.json({ ok: true, deletedPhotos })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menghapus laporan lembur.' },
      { status: 400 }
    )
  }
}
