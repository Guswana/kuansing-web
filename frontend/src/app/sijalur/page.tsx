import { Suspense } from 'react'
import { SijalurApp } from '@/components/sijalur/SijalurApp'

export default function SijalurPage() {
  return (
    <Suspense
      fallback={
        <div className="sijalur-root flex min-h-dvh items-center justify-center px-4">
          <p className="text-sm font-medium" style={{ color: 'var(--ink-secondary)' }}>
            Memuat aplikasi SIJALUR...
          </p>
        </div>
      }
    >
      <SijalurApp />
    </Suspense>
  )
}
