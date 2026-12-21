'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { LoginPortal } from '@/components/sijalur/components/Auth/LoginPortal'
import { SplashScreen } from '@/components/sijalur/components/Common/SplashScreen'
import { AppShell } from '@/components/sijalur/components/Layout/AppShell'
import { ToastBanner } from '@/components/sijalur/components/Layout/ToastBanner'
import { resolveKepalaBps } from '@/lib/sijalur/constants'
import { repository } from '@/lib/sijalur/repository'
import { useAutoTheme } from '@/components/sijalur/hooks/useAutoTheme'
import { AttendanceModule } from '@/components/sijalur/modules/AttendanceModule'
import { ArchiveModule } from '@/components/sijalur/modules/ArchiveModule'
import { RequestModule } from '@/components/sijalur/modules/RequestModule'
import { RekapCeklisModule } from '@/components/sijalur/modules/RekapCeklisModule'
import { AdminSpklModule } from '@/components/sijalur/modules/AdminSpklModule'
import { SptplModule } from '@/components/sijalur/modules/SptplModule'
import type {
  AdminMfaChallengeState,
  AdminUser,
  LaporanLembur,
  NavTabId,
  Pegawai,
  PermintaanLembur,
  SptplArsip,
  ToastMessage,
} from '@/types/sijalur'

export function SijalurApp() {
  const [activeTab, setActiveTab] = useState<NavTabId>('absensi')
  const [pegawaiList, setPegawaiList] = useState<Pegawai[]>([])
  const [permintaanList, setPermintaanList] = useState<PermintaanLembur[]>([])
  const [laporanList, setLaporanList] = useState<LaporanLembur[]>([])
  const [sptplList, setSptplList] = useState<SptplArsip[]>([])
  const [loggedInPegawai, setLoggedInPegawai] = useState<Pegawai | null>(null)
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null)
  const [pendingAdminMfa, setPendingAdminMfa] = useState<AdminMfaChallengeState | null>(null)
  const [sessionReady, setSessionReady] = useState(false)
  const [showSplash, setShowSplash] = useState(true)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const theme = useAutoTheme()
  const isLiveSupabase = repository.isLiveSupabase()

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => {
      const target = prev.find((t) => t.id === id)
      if (!target || target.exiting) return prev
      return prev.map((t) => (t.id === id ? { ...t, exiting: true } : t))
    })
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 480)
  }, [])

  const notify = useCallback(
    (type: 'success' | 'error' | 'info', title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      setToasts((prev) => [...prev.slice(-2), { id, type, title, description, exiting: false }])
      window.setTimeout(() => {
        dismissToast(id)
      }, 4200)
    },
    [dismissToast]
  )

  const refreshAllData = useCallback(async () => {
    setLoadError(null)
    try {
      const bootstrap = await repository.fetchBootstrap()
      setPegawaiList(bootstrap.pegawai)
      setPermintaanList(bootstrap.permintaan)
      setLaporanList(bootstrap.laporan)
      setSptplList(bootstrap.sptpl)
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Periksa koneksi Supabase SIKUANSING dan skema tabel.'
      setLoadError(msg)
      notify('error', 'Gagal Memuat Data Supabase', msg)
    } finally {
      setLoading(false)
    }
  }, [notify])

  useEffect(() => {
    let cancelled = false
    void Promise.all([
      repository
        .fetchBootstrap()
        .then((bootstrap) => {
          if (cancelled) return
          setLoadError(null)
          setPegawaiList(bootstrap.pegawai)
          setPermintaanList(bootstrap.permintaan)
          setLaporanList(bootstrap.laporan)
          setSptplList(bootstrap.sptpl)
        })
        .catch((err) => {
          if (cancelled) return
          const msg =
            err instanceof Error
              ? err.message
              : 'Periksa koneksi Supabase SIKUANSING dan skema tabel.'
          setLoadError(msg)
          notify('error', 'Gagal Memuat Data Supabase', msg)
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        }),
      repository
        .getSessionStatus()
        .then((status) => {
          if (cancelled) return
          setAdminUser(status.verifiedAdmin)
          setLoggedInPegawai(status.loggedInPegawai)
          setPendingAdminMfa(status.pendingMfa)
          if (status.verifiedAdmin && !status.loggedInPegawai) {
            setActiveTab('admin')
          }
        })
        .catch(() => {
          if (cancelled) return
          setAdminUser(null)
          setLoggedInPegawai(null)
          setPendingAdminMfa(null)
        }),
    ]).finally(() => {
      if (!cancelled) setSessionReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [notify])

  const handlePegawaiLogin = (pegawai: Pegawai, newlyEnrolledMfa = false) => {
    setLoggedInPegawai(pegawai)
    setActiveTab('absensi')
    void refreshAllData()
    notify(
      'success',
      newlyEnrolledMfa
        ? `Google Authenticator Aktif • Selamat datang, ${pegawai.nama}`
        : `Selamat datang, ${pegawai.nama}`,
      `${pegawai.status_kepegawaian} • Gol. ${pegawai.golongan} • ${pegawai.jabatan}`
    )
  }

  const handleAdminLogin = (
    user: AdminUser,
    newlyEnrolledMfa = false,
    linkedPegawai: Pegawai | null = null
  ) => {
    setAdminUser(user)
    if (linkedPegawai) {
      setLoggedInPegawai(linkedPegawai)
    }
    setPendingAdminMfa(null)
    setActiveTab('admin')
    void refreshAllData()
    notify(
      'success',
      user.isSuperAdmin
        ? 'Berhasil Masuk sebagai Admin SIKUANSING'
        : newlyEnrolledMfa
          ? 'Google Authenticator Admin Aktif'
          : 'Berhasil Masuk sebagai Admin SIJALUR',
      user.email
    )
  }

  const handleSignOutAll = async () => {
    try {
      await repository.signOut()
    } catch {
      // ignore sign-out error
    }
    setAdminUser(null)
    setPendingAdminMfa(null)
    setLoggedInPegawai(null)
    setPermintaanList([])
    setLaporanList([])
    setSptplList([])
    setActiveTab('absensi')
    void refreshAllData()
    notify('info', 'Anda telah keluar', 'Sesi SIJALUR ditutup dan tercatat di Log Aktivitas SIKUANSING.')
  }

  const isAuthenticated = Boolean(loggedInPegawai || adminUser)
  const isAdmin = Boolean(adminUser)
  const pendingCount = permintaanList.filter((p) => p.status === 'menunggu').length
  const kepalaBps = useMemo(() => resolveKepalaBps(pegawaiList), [pegawaiList])
  const effectiveActiveTab: NavTabId =
    !isAdmin && (activeTab === 'admin' || activeTab === 'sptpl') ? 'absensi' : activeTab

  const handleSplashDone = useCallback(() => {
    setShowSplash(false)
  }, [])

  return (
    <div className="sijalur-root" data-theme={theme.resolved}>
      {showSplash && <SplashScreen ready={sessionReady} onDone={handleSplashDone} />}

      {sessionReady && !isAuthenticated && (
        <LoginPortal
          pegawaiList={pegawaiList}
          loadingPegawai={loading}
          loadError={loadError}
          isLiveSupabase={isLiveSupabase}
          initialPendingAdminMfa={pendingAdminMfa}
          onCancelPendingAdminMfa={() => setPendingAdminMfa(null)}
          onRetryLoad={() => void refreshAllData()}
          onPegawaiLogin={handlePegawaiLogin}
          onAdminLogin={handleAdminLogin}
        />
      )}

      {sessionReady && isAuthenticated && (
        <AppShell
          activeTab={effectiveActiveTab}
          onSelectTab={setActiveTab}
          pendingCount={pendingCount}
          loggedInPegawai={loggedInPegawai}
          adminUser={adminUser}
          theme={theme}
          onSignOut={handleSignOutAll}
        >
          {effectiveActiveTab === 'absensi' && (
            <AttendanceModule
              loggedInPegawai={loggedInPegawai}
              pegawaiList={pegawaiList}
              laporanList={laporanList}
              kepalaBps={kepalaBps}
              isLiveSupabase={isLiveSupabase}
              isAdmin={isAdmin}
              onRefresh={refreshAllData}
              onNotify={notify}
            />
          )}

          {effectiveActiveTab === 'arsip' && (
            <ArchiveModule
              laporanList={laporanList}
              kepalaBps={kepalaBps}
              loading={loading}
              loggedInPegawai={loggedInPegawai}
              isLiveSupabase={isLiveSupabase}
              isAdmin={isAdmin}
              onRefresh={refreshAllData}
              onNotify={notify}
            />
          )}

          {effectiveActiveTab === 'permintaan' && (
            <RequestModule
              pegawaiList={pegawaiList}
              permintaanList={permintaanList}
              kepalaBps={kepalaBps}
              isAdmin={isAdmin}
              onRefresh={refreshAllData}
              onNotify={notify}
            />
          )}

          {effectiveActiveTab === 'rekap' && (
            <RekapCeklisModule
              pegawaiList={pegawaiList}
              laporanList={laporanList}
              loggedInPegawai={loggedInPegawai}
              isAdmin={isAdmin}
              onRefresh={refreshAllData}
              onNotify={notify}
            />
          )}

          {effectiveActiveTab === 'admin' && isAdmin && (
            <AdminSpklModule
              adminUser={adminUser}
              isLiveSupabase={isLiveSupabase}
              pegawaiList={pegawaiList}
              permintaanList={permintaanList}
              kepalaBps={kepalaBps}
              onAuthenticated={(user) => {
                setAdminUser(user)
                notify('success', 'Berhasil Masuk sebagai Admin', user.email)
              }}
              onRefresh={refreshAllData}
              onNotify={notify}
            />
          )}

          {effectiveActiveTab === 'sptpl' && isAdmin && (
            <SptplModule
              adminUser={adminUser}
              isLiveSupabase={isLiveSupabase}
              laporanList={laporanList}
              sptplList={sptplList}
              kepalaBps={kepalaBps}
              onAuthenticated={(user) => {
                setAdminUser(user)
                notify('success', 'Berhasil Masuk sebagai Admin', user.email)
              }}
              onRefresh={refreshAllData}
              onNotify={notify}
            />
          )}
        </AppShell>
      )}

      <ToastBanner toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
