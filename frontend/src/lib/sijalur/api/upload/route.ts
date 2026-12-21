import { NextResponse } from 'next/server'
import { uploadDokumentasiFotoInStorage } from '@/lib/sijalur/db'
import { getSijalurSession } from '@/lib/sijalur/session'

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

export async function POST(request: Request) {
  try {
    const session = await getSijalurSession()
    if (!session) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file')
    const pegawaiNip = String(formData.get('pegawaiNip') ?? session.pegawai?.nip ?? 'pegawai')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Berkas gambar tidak ditemukan.' }, { status: 400 })
    }

    const contentType = file.type || 'image/jpeg'
    if (!ALLOWED_TYPES.has(contentType)) {
      return NextResponse.json(
        { error: 'Hanya gambar JPG, PNG, atau WEBP yang diperbolehkan.' },
        { status: 400 }
      )
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran gambar melebihi batas 5 MB setelah kompresi.' },
        { status: 400 }
      )
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const publicUrl = await uploadDokumentasiFotoInStorage(buffer, contentType, pegawaiNip)

    return NextResponse.json({ url: publicUrl }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal mengunggah foto dokumentasi.' },
      { status: 500 }
    )
  }
}
