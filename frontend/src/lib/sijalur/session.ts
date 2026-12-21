import 'server-only'

import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { supabase } from '@/lib/supabase/server'
import { SIJALUR_APPLICATION_NAME } from '@/lib/sijalur/constants'
import { getPegawaiById } from '@/lib/sijalur/db'
import type { AdminUser, Pegawai } from '@/types/sijalur'

const SESSION_COOKIE_NAME = 'sijalur_session'
const PENDING_ADMIN_COOKIE_NAME = 'sijalur_pending_admin'
const SESSION_DURATION_SECONDS = 8 * 60 * 60 // 8 hours
const PENDING_MFA_DURATION_SECONDS = 10 * 60 // 10 minutes

export type SijalurSessionMode = 'pegawai' | 'admin'

export interface VerifiedSijalurSession {
  sessionId: string
  userId: string
  userName: string
  userRole: 'admin_hub' | 'admin_application' | 'pegawai'
  mode: SijalurSessionMode
  adminUser: AdminUser | null
  pegawai: Pegawai | null
}

function getSecret(): string {
  const secret = process.env.SESSION_SECRET
  if (!secret) {
    throw new Error('SESSION_SECRET belum dikonfigurasi pada environment server.')
  }
  return secret
}

function sign(value: string): string {
  return createHmac('sha256', getSecret()).update(value).digest('base64url')
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

function createSessionToken(
  sessionId: string,
  userId: string,
  mode: SijalurSessionMode,
  expiresUnix: number
): string {
  const payload = `${sessionId}.${userId}.${mode}.${expiresUnix}`
  return `${payload}.${sign(payload)}`
}

function verifySessionToken(token: string): {
  sessionId: string
  userId: string
  mode: SijalurSessionMode
  expiresUnix: number
} | null {
  const parts = token.split('.')
  if (parts.length !== 5) return null
  const [sessionId, userId, mode, expiresStr, signature] = parts
  if (!sessionId || !userId || (mode !== 'pegawai' && mode !== 'admin') || !expiresStr || !signature) {
    return null
  }
  const payload = `${sessionId}.${userId}.${mode}.${expiresStr}`
  if (!safeCompare(signature, sign(payload))) return null
  const expiresUnix = Number(expiresStr)
  if (!Number.isSafeInteger(expiresUnix) || expiresUnix <= Math.floor(Date.now() / 1000)) {
    return null
  }
  return { sessionId, userId, mode, expiresUnix }
}

export async function setPendingAdminCookie(userId: string): Promise<void> {
  const now = new Date()
  const expiresAt = new Date(now.getTime() + PENDING_MFA_DURATION_SECONDS * 1000)
  const expiresUnix = Math.floor(expiresAt.getTime() / 1000)
  const payload = `${userId}.${expiresUnix}`
  const token = `${payload}.${sign(payload)}`

  const cookieStore = await cookies()
  cookieStore.set(PENDING_ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  })
}

export async function getPendingAdminUserId(): Promise<string | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(PENDING_ADMIN_COOKIE_NAME)?.value
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [userId, expiresStr, signature] = parts
  if (!userId || !expiresStr || !signature) return null
  const payload = `${userId}.${expiresStr}`
  if (!safeCompare(signature, sign(payload))) return null
  const expiresUnix = Number(expiresStr)
  if (!Number.isSafeInteger(expiresUnix) || expiresUnix <= Math.floor(Date.now() / 1000)) {
    return null
  }
  return userId
}

export async function clearPendingAdminCookie(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(PENDING_ADMIN_COOKIE_NAME)
}

export async function getSijalurApplicationId(): Promise<string> {
  const { data, error } = await supabase
    .from('applications')
    .select('application_id, application_name')
    .ilike('application_name', SIJALUR_APPLICATION_NAME)
    .maybeSingle()

  if (error) {
    throw new Error(`Gagal membaca data aplikasi SIJALUR: ${error.message}`)
  }
  if (!data?.application_id) {
    throw new Error('Aplikasi SIJALUR belum terdaftar di tabel applications SIKUANSING.')
  }
  return data.application_id
}

/**
 * Deactivates any previously active session for this user so the global
 * single-active-session constraint (`uq_user_sessions_one_active_per_user`)
 * is respected and every transition is recorded in `session_logs`.
 */
export async function revokeActiveSessionsForUser(userId: string): Promise<void> {
  const { data: activeSessions } = await supabase
    .from('user_sessions')
    .select('user_session_id, expires_at')
    .eq('user_id', userId)
    .eq('user_session_status', 'active')

  if (!activeSessions || activeSessions.length === 0) return

  const nowIso = new Date().toISOString()
  const nowMs = Date.now()

  for (const row of activeSessions) {
    const isExpired = new Date(row.expires_at).getTime() <= nowMs
    await supabase
      .from('user_sessions')
      .update({
        user_session_status: 'non_active',
        last_activity_at: nowIso,
      })
      .eq('user_session_id', row.user_session_id)

    await supabase.from('session_logs').insert({
      user_session_id: row.user_session_id,
      time_log: nowIso,
      activity: isExpired ? 'expired' : 'revoked',
    })
  }
}

export async function createSijalurSession(
  userId: string,
  mode: SijalurSessionMode
): Promise<string> {
  const applicationId = await getSijalurApplicationId()
  await revokeActiveSessionsForUser(userId)

  const now = new Date()
  const nowIso = now.toISOString()
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_SECONDS * 1000)
  const sessionId = randomUUID()

  const { error: insertErr } = await supabase.from('user_sessions').insert({
    user_session_id: sessionId,
    user_id: userId,
    application_id: applicationId,
    user_session_status: 'active',
    created_at: nowIso,
    expires_at: expiresAt.toISOString(),
    last_activity_at: nowIso,
  })

  if (insertErr) {
    throw new Error(`Gagal membuat sesi SIJALUR: ${insertErr.message}`)
  }

  await supabase.from('session_logs').insert({
    user_session_id: sessionId,
    time_log: nowIso,
    activity: 'login',
  })

  const expiresUnix = Math.floor(expiresAt.getTime() / 1000)
  const token = createSessionToken(sessionId, userId, mode, expiresUnix)

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  })
  cookieStore.delete(PENDING_ADMIN_COOKIE_NAME)

  return sessionId
}

export async function getSijalurSession(): Promise<VerifiedSijalurSession | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value
  if (!token) return null

  let parsed: ReturnType<typeof verifySessionToken>
  try {
    parsed = verifySessionToken(token)
  } catch {
    return null
  }
  if (!parsed) return null

  let applicationId: string
  try {
    applicationId = await getSijalurApplicationId()
  } catch {
    return null
  }

  const { data: sessionRow, error: sessionErr } = await supabase
    .from('user_sessions')
    .select('user_session_id, user_id, application_id, user_session_status, expires_at')
    .eq('user_session_id', parsed.sessionId)
    .eq('user_id', parsed.userId)
    .eq('application_id', applicationId)
    .eq('user_session_status', 'active')
    .gt('expires_at', new Date().toISOString())
    .maybeSingle()

  if (sessionErr || !sessionRow) return null

  const { data: user, error: userErr } = await supabase
    .from('users')
    .select('user_id, user_name, user_role, user_status')
    .eq('user_id', parsed.userId)
    .eq('user_status', 'active')
    .maybeSingle()

  if (userErr || !user) return null

  const role = user.user_role as 'admin_hub' | 'admin_application' | 'pegawai'

  if (role === 'admin_hub') {
    return {
      sessionId: sessionRow.user_session_id,
      userId: user.user_id,
      userName: user.user_name,
      userRole: role,
      mode: 'admin',
      adminUser: {
        id: user.user_id,
        email: user.user_name,
        username: user.user_name,
        role: 'admin_hub',
        isSuperAdmin: true,
        hasOwnTotp: false,
      },
      pegawai: null,
    }
  }

  const { data: perm } = await supabase
    .from('applications_permissions')
    .select('application_permission_admin, application_permission_access')
    .eq('user_id', user.user_id)
    .eq('application_id', applicationId)
    .maybeSingle()

  if (role === 'admin_application') {
    if (perm?.application_permission_admin !== 'active') return null
    return {
      sessionId: sessionRow.user_session_id,
      userId: user.user_id,
      userName: user.user_name,
      userRole: role,
      mode: 'admin',
      adminUser: {
        id: user.user_id,
        email: user.user_name,
        username: user.user_name,
        role: 'admin_application',
        isSuperAdmin: true,
        hasOwnTotp: false,
      },
      pegawai: null,
    }
  }

  // role === 'pegawai'
  const pegawai = await getPegawaiById(user.user_id)
  if (!pegawai) return null

  if (parsed.mode === 'admin') {
    if (perm?.application_permission_admin !== 'active') return null
    return {
      sessionId: sessionRow.user_session_id,
      userId: user.user_id,
      userName: user.user_name,
      userRole: role,
      mode: 'admin',
      adminUser: {
        id: user.user_id,
        email: `${pegawai.nama} (${user.user_name})`,
        username: user.user_name,
        role: 'pegawai',
        isSuperAdmin: false,
        hasOwnTotp: true,
      },
      pegawai: perm?.application_permission_access === 'active' ? pegawai : null,
    }
  }

  if (perm?.application_permission_access !== 'active') return null
  return {
    sessionId: sessionRow.user_session_id,
    userId: user.user_id,
    userName: user.user_name,
    userRole: role,
    mode: 'pegawai',
    adminUser: null,
    pegawai,
  }
}

export async function destroySijalurSession(): Promise<void> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (token) {
    let parsed: ReturnType<typeof verifySessionToken> = null
    try {
      parsed = verifySessionToken(token)
    } catch {
      parsed = null
    }
    if (parsed) {
      const nowIso = new Date().toISOString()
      await supabase
        .from('user_sessions')
        .update({
          user_session_status: 'non_active',
          last_activity_at: nowIso,
        })
        .eq('user_session_id', parsed.sessionId)
        .eq('user_id', parsed.userId)
        .eq('user_session_status', 'active')

      await supabase.from('session_logs').insert({
        user_session_id: parsed.sessionId,
        time_log: nowIso,
        activity: 'logout',
      })
    }
  }

  cookieStore.delete(SESSION_COOKIE_NAME)
  cookieStore.delete(PENDING_ADMIN_COOKIE_NAME)
}
