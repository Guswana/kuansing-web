import { NextResponse } from 'next/server'
import { createSptplArsipInDb, listSptplArsipFromDb } from '@/lib/sijalur/db'
import { getSijalurSession } from '@/lib/sijalur/session'
import type { SptplArsip } from '@/types/sijalur'

export async function GET() {
  try {
    const session = await getSijalurSession()
    if (!session) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
    }
    const list = await listSptplArsipFromDb()
    return NextResponse.json({ data: list })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat arsip SPTPL.' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSijalurSession()
    if (!session?.adminUser) {
      return NextResponse.json(
        { error: 'Hanya Admin SIJALUR yang dapat menyimpan arsip SPTPL.' },
        { status: 403 }
      )
    }

    const body = (await request.json()) as Omit<SptplArsip, 'id' | 'created_at'>
    const created = await createSptplArsipInDb({
      ...body,
      created_by: body.created_by ?? session.adminUser.email,
    })
    return NextResponse.json({ data: created }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menyimpan arsip SPTPL.' },
      { status: 400 }
    )
  }
}
