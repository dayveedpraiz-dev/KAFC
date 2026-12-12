'use client'

import {
  BarChart3,
  Building2,
  ClipboardList,
  FolderTree,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { signOut } from '@/app/admin/actions/auth'
import { Logo } from '@/components/brand/logo'
import { cn } from '@/lib/cn'
import type { AdminRole } from '@/lib/types'

const NAV = [
  { href: '/admin', label: 'Overview', Icon: LayoutDashboard },
  { href: '/admin/payments', label: 'Payments', Icon: Receipt, badge: true },
  { href: '/admin/contestants', label: 'Nominees', Icon: Users },
  { href: '/admin/categories', label: 'Categories', Icon: FolderTree },
  { href: '/admin/results', label: 'Results', Icon: BarChart3 },
  { href: '/admin/accounts', label: 'Bank accounts', Icon: Building2, superOnly: true },
  { href: '/admin/settings', label: 'Settings', Icon: Settings, superOnly: true },
  { href: '/admin/admins', label: 'Administrators', Icon: ShieldCheck, superOnly: true },
  { href: '/admin/audit', label: 'Audit log', Icon: ClipboardList },
] as const

export function AdminNav({
  role,
  name,
  email,
  pendingCount,
}: {
  role: AdminRole
  name: string | null
  email: string
  pendingCount: number
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const items = NAV.filter((n) => !('superOnly' in n && n.superOnly) || role === 'super_admin')

  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href))

  const links = (
    <nav className="flex flex-col gap-1" aria-label="Admin">
      {items.map(({ href, label, Icon, ...rest }) => (
        <Link
          key={href}
          href={href}
          onClick={() => setOpen(false)}
          aria-current={isActive(href) ? 'page' : undefined}
          className={cn(
            'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
            isActive(href) ? 'bg-gold-500/12 text-gold-100 ring-1 ring-gold-500/30' : 'text-ivory/70 hover:bg-white/5 hover:text-ivory',
          )}
        >
          <Icon className="size-4.5 shrink-0" aria-hidden />
          <span className="flex-1">{label}</span>
          {'badge' in rest && rest.badge && pendingCount > 0 && (
            <span className="rounded-full bg-ember-500 px-2 py-0.5 text-[0.65rem] font-bold text-white tabular-nums">
              {pendingCount > 99 ? '99+' : pendingCount}
            </span>
          )}
        </Link>
      ))}
    </nav>
  )

  const footer = (
    <div className="border-t border-white/[0.06] pt-4">
      <p className="truncate text-sm font-semibold text-ivory">{name || email}</p>
      <p className="truncate text-xs text-smoke">{email}</p>
      <p className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold-400">
        {role === 'super_admin' ? 'Super admin' : 'Admin'}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-1">
        <Link
          href="/admin/account"
          onClick={() => setOpen(false)}
          aria-current={isActive('/admin/account') ? 'page' : undefined}
          className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-mist hover:bg-white/5 hover:text-gold-200 aria-[current=page]:text-gold-200"
        >
          <KeyRound className="size-4" aria-hidden /> My account
        </Link>
        <form action={signOut}>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-mist hover:bg-white/5 hover:text-ember-300"
          >
            <LogOut className="size-4" aria-hidden /> Sign out
          </button>
        </form>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col gap-6 border-r border-white/[0.06] bg-ink-950 px-4 py-6 lg:flex">
        <div className="px-2">
          <Logo href="/admin" />
        </div>
        <div className="flex-1 overflow-y-auto">{links}</div>
        <Link href="/" className="px-3 text-xs font-semibold text-smoke hover:text-gold-200" target="_blank">
          View public site ↗
        </Link>
        {footer}
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-white/[0.06] bg-ink-950/95 px-4 backdrop-blur lg:hidden">
        <Logo href="/admin" />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="relative flex size-10 items-center justify-center rounded-xl border border-white/10"
          aria-label="Open admin menu"
        >
          <Menu className="size-5" aria-hidden />
          {pendingCount > 0 && <span className="absolute -right-1 -top-1 size-3 rounded-full bg-ember-500" aria-hidden />}
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button type="button" className="absolute inset-0 bg-black/70" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="relative flex w-72 max-w-[85vw] flex-col gap-6 overflow-y-auto bg-ink-950 px-4 py-5">
            <div className="flex items-center justify-between px-2">
              <Logo href="/admin" />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-2 hover:bg-white/5">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <div className="flex-1">{links}</div>
            {footer}
          </div>
        </div>
      )}
    </>
  )
}
