import { Suspense } from 'react'
import { AdminNav } from '@/components/admin/admin-nav'
import { Skeleton } from '@/components/ui/primitives'
import { requireAdminPage } from '@/lib/auth'
import { getPendingCount } from '@/lib/data/admin'
import { isSupabaseConfigured } from '@/lib/env'
import { redirect } from 'next/navigation'

// Every admin view checks the session and reads live payment data on each
// request, so navigations here are allowed to wait for the server.
export const instant = false

async function AdminShell({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) redirect('/admin/login')
  const admin = await requireAdminPage()
  const pending = await getPendingCount().catch(() => 0)
  return (
    <>
      <AdminNav role={admin.role} name={admin.full_name} email={admin.email} pendingCount={pending} />
      <div className="lg:pl-64">
        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-8 sm:py-10">{children}</main>
      </div>
    </>
  )
}

function ShellFallback() {
  return (
    <div className="lg:pl-64">
      <div className="fixed inset-y-0 left-0 hidden w-64 border-r border-white/[0.06] bg-ink-950 lg:block" />
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-8">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  )
}

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  )
}
