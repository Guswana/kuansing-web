'use server'

import {
  GET as getBootstrap,
} from '@/lib/sijalur/api/bootstrap/route'
import {
  GET as getSession,
} from '@/lib/sijalur/api/auth/session/route'
import {
  POST as adminLogin,
} from '@/lib/sijalur/api/auth/admin/login/route'
import {
  POST as adminVerify,
} from '@/lib/sijalur/api/auth/admin/verify/route'
import {
  POST as logout,
} from '@/lib/sijalur/api/auth/logout/route'
import {
  POST as pegawaiBegin,
} from '@/lib/sijalur/api/auth/pegawai/begin/route'
import {
  POST as pegawaiVerify,
} from '@/lib/sijalur/api/auth/pegawai/verify/route'
import {
  GET as getMfa,
  POST as postMfa,
} from '@/lib/sijalur/api/mfa/route'
import {
  GET as getPegawai,
  POST as postPegawai,
} from '@/lib/sijalur/api/pegawai/route'
import {
  PATCH as patchPegawai,
  DELETE as deletePegawai,
} from '@/lib/sijalur/api/pegawai/[id]/route'
import {
  GET as getPermintaan,
  POST as postPermintaan,
} from '@/lib/sijalur/api/permintaan/route'
import {
  PATCH as patchPermintaan,
  DELETE as deletePermintaan,
} from '@/lib/sijalur/api/permintaan/[id]/route'
import {
  GET as getLaporan,
  POST as postLaporan,
} from '@/lib/sijalur/api/laporan/route'
import {
  PATCH as patchLaporan,
  DELETE as deleteLaporan,
} from '@/lib/sijalur/api/laporan/[id]/route'
import {
  GET as getSptpl,
  POST as postSptpl,
} from '@/lib/sijalur/api/sptpl/route'
import {
  DELETE as deleteSptpl,
} from '@/lib/sijalur/api/sptpl/[id]/route'
import {
  POST as upload,
} from '@/lib/sijalur/api/upload/route'

type ActionResult = { status: number; data: unknown }

/**
 * Server Action internal SIJALUR.
 * Menjalankan implementasi server di src/lib tanpa HTTP endpoint /api.
 */
export async function invokeSijalurAction(
  path: string,
  method: string = 'GET',
  payload?: Record<string, unknown> | FormData | null
): Promise<ActionResult> {
  const url = new URL(path, 'http://sijalur.internal')
  const normalizedMethod = method.toUpperCase()
  let request: Request

  if (payload instanceof FormData) {
    request = new Request(url, { method: normalizedMethod, body: payload })
  } else if (payload !== undefined && payload !== null) {
    request = new Request(url, {
      method: normalizedMethod,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } else {
    request = new Request(url, { method: normalizedMethod })
  }

  const context = (id: string) => ({ params: Promise.resolve({ id }) })
  let response: Response
  const pathname = url.pathname.split('/').filter(Boolean).join('/')
  const segments = pathname.split('/').filter(Boolean)
  const id = segments.length > 3 ? decodeURIComponent(segments[3]) : ''

  if (pathname === 'api/sijalur/bootstrap' && normalizedMethod === 'GET') response = await getBootstrap()
  else if (pathname === 'api/sijalur/auth/session' && normalizedMethod === 'GET') response = await getSession()
  else if (pathname === 'api/sijalur/auth/admin/login' && normalizedMethod === 'POST') response = await adminLogin(request)
  else if (pathname === 'api/sijalur/auth/admin/verify' && normalizedMethod === 'POST') response = await adminVerify(request)
  else if (pathname === 'api/sijalur/auth/logout' && normalizedMethod === 'POST') response = await logout()
  else if (pathname === 'api/sijalur/auth/pegawai/begin' && normalizedMethod === 'POST') response = await pegawaiBegin(request)
  else if (pathname === 'api/sijalur/auth/pegawai/verify' && normalizedMethod === 'POST') response = await pegawaiVerify(request)
  else if (pathname === 'api/sijalur/mfa' && normalizedMethod === 'GET') response = await getMfa(request)
  else if (pathname === 'api/sijalur/mfa' && normalizedMethod === 'POST') response = await postMfa(request)
  else if (pathname === 'api/sijalur/pegawai' && normalizedMethod === 'GET') response = await getPegawai()
  else if (pathname === 'api/sijalur/pegawai' && normalizedMethod === 'POST') response = await postPegawai(request)
  else if (segments[0] === 'api' && segments[1] === 'sijalur' && segments[2] === 'pegawai' && id && normalizedMethod === 'PATCH') response = await patchPegawai(request, context(id))
  else if (segments[0] === 'api' && segments[1] === 'sijalur' && segments[2] === 'pegawai' && id && normalizedMethod === 'DELETE') response = await deletePegawai(request, context(id))
  else if (pathname === 'api/sijalur/permintaan' && normalizedMethod === 'GET') response = await getPermintaan()
  else if (pathname === 'api/sijalur/permintaan' && normalizedMethod === 'POST') response = await postPermintaan(request)
  else if (segments[0] === 'api' && segments[1] === 'sijalur' && segments[2] === 'permintaan' && id && normalizedMethod === 'PATCH') response = await patchPermintaan(request, context(id))
  else if (segments[0] === 'api' && segments[1] === 'sijalur' && segments[2] === 'permintaan' && id && normalizedMethod === 'DELETE') response = await deletePermintaan(request, context(id))
  else if (pathname === 'api/sijalur/laporan' && normalizedMethod === 'GET') response = await getLaporan(request)
  else if (pathname === 'api/sijalur/laporan' && normalizedMethod === 'POST') response = await postLaporan(request)
  else if (segments[0] === 'api' && segments[1] === 'sijalur' && segments[2] === 'laporan' && id && normalizedMethod === 'PATCH') response = await patchLaporan(request, context(id))
  else if (segments[0] === 'api' && segments[1] === 'sijalur' && segments[2] === 'laporan' && id && normalizedMethod === 'DELETE') response = await deleteLaporan(request, context(id))
  else if (pathname === 'api/sijalur/sptpl' && normalizedMethod === 'GET') response = await getSptpl()
  else if (pathname === 'api/sijalur/sptpl' && normalizedMethod === 'POST') response = await postSptpl(request)
  else if (segments[0] === 'api' && segments[1] === 'sijalur' && segments[2] === 'sptpl' && id && normalizedMethod === 'DELETE') response = await deleteSptpl(request, context(id))
  else if (pathname === 'api/sijalur/upload' && normalizedMethod === 'POST') response = await upload(request)
  else throw new Error(`Operasi SIJALUR tidak dikenali: ${normalizedMethod} ${url.pathname}`)

  const data = await response.json().catch(() => ({}))
  return { status: response.status, data }
}
