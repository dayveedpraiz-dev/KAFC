import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: { template: '%s · KCFA Admin', default: 'KCFA Admin' },
  robots: { index: false, follow: false },
}

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-ink-900">{children}</div>
}
