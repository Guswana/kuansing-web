import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './sijalur.css'

export const metadata: Metadata = {
  title: 'SIJALUR — Sistem Informasi Jadwal & Administrasi Lembur | BPS Kabupaten Kuantan Singingi',
  description:
    'Sistem Informasi Jadwal & Administrasi Lembur (SIJALUR) Badan Pusat Statistik Kabupaten Kuantan Singingi — Absensi Lembur, Laporan PDF/Excel, Form Permintaan, SPKL, dan SPTPL.',
  icons: {
    icon: '/logo-bps.png',
    shortcut: '/logo-bps.png',
    apple: '/logo-bps.png',
  },
}

export default function SijalurLayout({ children }: { children: ReactNode }) {
  return <>{children}</>
}
