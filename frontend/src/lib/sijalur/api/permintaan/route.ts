import { NextResponse } from 'next/server'
import { createPermintaanLemburInDb, listPermintaanLemburFromDb } from '@/lib/sijalur/db'
import { getSijalurSession } from '@/lib/sijalur/session'
import type { PermintaanLembur } from '@/types/sijalur'

export async function GET() {
  try {
    const session = await getSijalurSession()
    if (!session) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
    }
    const list = await listPermintaanLemburFromDb()
    return NextResponse.json({ data: list })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat permintaan lembur.' },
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
      PermintaanLembur,
      'id' | 'status' | 'created_at' | 'updated_at'
    >
    const created = await createPermintaanLemburInDb(body)
    return NextResponse.json({ data: created }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menyimpan permintaan lembur.' },
      { status: 400 }
    )
  }
}
