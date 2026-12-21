'use client'

import { useCallback, useEffect, useSyncExternalStore } from 'react'

export type ThemePreference = 'auto' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

const THEME_STORAGE_KEY = 'bps_lembur_theme_preference'
const preferenceListeners = new Set<() => void>()

function emitPreferenceChange() {
  for (const listener of preferenceListeners) {
    listener()
  }
}

function subscribePreference(onStoreChange: () => void): () => void {
  preferenceListeners.add(onStoreChange)
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) {
      onStoreChange()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    preferenceListeners.delete(onStoreChange)
    window.removeEventListener('storage', onStorage)
  }
}

function subscribeTimeTheme(onStoreChange: () => void): () => void {
  const timer = window.setInterval(onStoreChange, 30_000)
  return () => window.clearInterval(timer)
}

export function getTimeBasedTheme(date = new Date()): ResolvedTheme {
  const hour = date.getHours()
  return hour >= 6 && hour < 18 ? 'light' : 'dark'
}

function getServerThemePreference(): ThemePreference {
  return 'auto'
}

function getServerTimeTheme(): ResolvedTheme {
  return 'light'
}

export function readStoredThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return 'auto'
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY)
    if (raw === 'auto' || raw === 'light' || raw === 'dark') {
      return raw
    }
  } catch {
    // ignore storage restrictions
  }
  return 'auto'
}

export interface AutoThemeState {
  preference: ThemePreference
  resolved: ResolvedTheme
  setPreference: (pref: ThemePreference) => void
  cyclePreference: () => void
  shortLabel: string
  tooltip: string
}

export function useAutoTheme(): AutoThemeState {
  const preference = useSyncExternalStore(
    subscribePreference,
    readStoredThemePreference,
    getServerThemePreference
  )
  const timeTheme = useSyncExternalStore(
    subscribeTimeTheme,
    getTimeBasedTheme,
    getServerTimeTheme
  )

  const resolved: ResolvedTheme = preference === 'auto' ? timeTheme : preference

  // Keep a dedicated data attribute for portaled overlays (e.g. PrintModal), cleaned up on unmount
  useEffect(() => {
    if (typeof document === 'undefined') return
    document.documentElement.setAttribute('data-sijalur-theme', resolved)
    return () => {
      document.documentElement.removeAttribute('data-sijalur-theme')
    }
  }, [resolved])

  const setPreference = useCallback((pref: ThemePreference) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, pref)
    } catch {
      // ignore storage errors
    }
    emitPreferenceChange()
  }, [])

  const cyclePreference = useCallback(() => {
    const prev = readStoredThemePreference()
    const next: ThemePreference =
      prev === 'auto'
        ? timeTheme === 'light'
          ? 'dark'
          : 'light'
        : prev === 'light'
          ? 'dark'
          : 'auto'
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // ignore
    }
    emitPreferenceChange()
  }, [timeTheme])

  const shortLabel =
    preference === 'auto'
      ? resolved === 'light'
        ? 'Otomatis • Cerah'
        : 'Otomatis • Malam'
      : preference === 'light'
        ? 'Mode Cerah'
        : 'Mode Gelap'

  const tooltip =
    preference === 'auto'
      ? `Tema Otomatis aktif (06:00–17:59 Cerah, 18:00–05:59 Gelap • saat ini ${resolved === 'light' ? 'Cerah' : 'Gelap'}). Klik untuk ganti manual.`
      : `Tema manual: ${preference === 'light' ? 'Cerah' : 'Gelap'}. Klik untuk beralih.`

  return {
    preference,
    resolved,
    setPreference,
    cyclePreference,
    shortLabel,
    tooltip,
  }
}
