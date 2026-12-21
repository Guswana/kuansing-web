import { NextResponse } from 'next/server'
import { destroySijalurSession } from '@/lib/sijalur/session'

export async function POST() {
  try {
    await destroySijalurSession()
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal keluar dari sesi SIJALUR.' },
      { status: 500 }
    )
  }
}
