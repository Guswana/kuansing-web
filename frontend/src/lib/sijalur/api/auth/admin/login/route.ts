import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { supabase } from '@/lib/supabase/server'
import { beginPegawaiAuthenticator, getPegawaiById } from '@/lib/sijalur/db'
import {
  createSijalurSession,
  getSijalurApplicationId,
  setPendingAdminCookie,
} from '@/lib/sijalur/session'
import { buildOtpAuthUri, generateQrDataUrl } from '@/lib/sijalur/totp'
import type { AdminUser } from '@/types/sijalur'

const INVALID_MSG = 'Username atau kata sandi SIKUANSING tidak sesuai.'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      username?: string
      email?: string
      password?: string
    }
    const cleanUsername = String(body.username ?? body.email ?? '').trim()
    const password = String(body.password ?? '')

    if (!cleanUsername || !password) {
      return NextResponse.json(
        { error: 'Username SIKUANSING dan kata sandi wajib diisi.' },
        { status: 400 }
      )
    }

    const { data: user, error: userErr } = await supabase
      .from('users')
      .select('user_id, user_name, user_role, user_status')
      .ilike('user_name', cleanUsername)
      .eq('user_status', 'active')
      .maybeSingle()

    if (userErr) {
      return NextResponse.json(
        { error: `Gagal memeriksa akun: ${userErr.message}` },
        { status: 500 }
      )
    }

    if (!user) {
      return NextResponse.json({ error: INVALID_MSG }, { status: 401 })
    }

    const role = user.user_role as 'admin_hub' | 'admin_application' | 'pegawai'
    const sijalurAppId = await getSijalurApplicationId()

    // 1. Admin Hub atau Admin Aplikasi (password dari user_admin)
    if (role === 'admin_hub' || role === 'admin_application') {
      if (role === 'admin_application') {
        const { data: perm } = await supabase
          .from('applications_permissions')
          .select('application_permission_admin')
          .eq('user_id', user.user_id)
          .eq('application_id', sijalurAppId)
          .maybeSingle()

        if (perm?.application_permission_admin !== 'active') {
          return NextResponse.json(
            { error: 'Akun Admin Aplikasi ini tidak ditugaskan untuk SIJALUR.' },
            { status: 403 }
          )
        }
      }

      const { data: adminCred } = await supabase
        .from('user_admin')
        .select('user_admin_password')
        .eq('user_id', user.user_id)
        .maybeSingle()

      if (!adminCred?.user_admin_password) {
        return NextResponse.json({ error: INVALID_MSG }, { status: 401 })
      }

      const valid = await bcrypt.compare(password, adminCred.user_admin_password)
      if (!valid) {
        return NextResponse.json({ error: INVALID_MSG }, { status: 401 })
      }

      await createSijalurSession(user.user_id, 'admin')

      const adminUser: AdminUser = {
        id: user.user_id,
        email: user.user_name,
        username: user.user_name,
        role,
        isSuperAdmin: true,
        hasOwnTotp: false,
      }

      return NextResponse.json({
        status: 'authenticated_super_admin',
        adminUser,
        pegawai: null,
      })
    }

    // 2. Pegawai yang memiliki hak Admin SIJALUR (mis. Kasubbag Umum / fmulyani)
    const { data: perm } = await supabase
      .from('applications_permissions')
      .select('application_permission_admin, application_permission_access')
      .eq('user_id', user.user_id)
      .eq('application_id', sijalurAppId)
      .maybeSingle()

    if (perm?.application_permission_admin !== 'active') {
      return NextResponse.json(
        {
          error:
            'Akun pegawai ini tidak memiliki hak Admin SIJALUR. Masuk melalui tab Pegawai atau hubungi Admin Hub SIKUANSING.',
        },
        { status: 403 }
      )
    }

    const { data: pegCred } = await supabase
      .from('user_pegawai')
      .select('user_pegawai_password')
      .eq('user_id', user.user_id)
      .maybeSingle()

    if (!pegCred?.user_pegawai_password) {
      return NextResponse.json({ error: INVALID_MSG }, { status: 401 })
    }

    const valid = await bcrypt.compare(password, pegCred.user_pegawai_password)
    if (!valid) {
      return NextResponse.json({ error: INVALID_MSG }, { status: 401 })
    }

    const pegawai = await getPegawaiById(user.user_id)
    if (!pegawai) {
      return NextResponse.json({ error: 'Detail pegawai tidak ditemukan.' }, { status: 404 })
    }

    await setPendingAdminCookie(user.user_id)
    const begin = await beginPegawaiAuthenticator(user.user_id)

    const adminUser: AdminUser = {
      id: user.user_id,
      email: `${pegawai.nama} (${user.user_name})`,
      username: user.user_name,
      role: 'pegawai',
      isSuperAdmin: false,
      hasOwnTotp: true,
    }

    if (begin.enrolled) {
      return NextResponse.json({
        status: 'needs_verify',
        adminUser,
        factorId: user.user_id,
      })
    }

    const secret = begin.secret ?? ''
    const otpauthUri = buildOtpAuthUri(pegawai.nama, secret)
    const qrCodeDataUrl = await generateQrDataUrl(otpauthUri)

    return NextResponse.json({
      status: 'needs_enroll',
      adminUser,
      factorId: user.user_id,
      secret,
      otpauthUri,
      qrCodeDataUrl,
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal masuk ke akun Admin SIJALUR.' },
      { status: 500 }
    )
  }
}
