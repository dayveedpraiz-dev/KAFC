import { ChevronLeft, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/primitives'
import { cn } from '@/lib/cn'
import type { TransactionStatus } from '@/lib/types'

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-white/[0.06] pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-4xl uppercase leading-none tracking-tight">{title}</h1>
        {description && <div className="mt-2 max-w-2xl text-sm text-mist">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({ title, actions, children, className }: { title?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-2xl border border-white/[0.07] bg-ink-850/70', className)}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
          {title && <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-ivory/85">{title}</h2>}
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  )
}

export function StatCard({
  label,
  value,
  hint,
  tone = 'default',
  href,
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  tone?: 'default' | 'gold' | 'amber' | 'green' | 'red'
  href?: string
}) {
  const toneClass = {
    default: 'text-ivory',
    gold: 'text-gold-metal',
    amber: 'text-amber-200',
    green: 'text-emerald-300',
    red: 'text-ember-300',
  }[tone]
  const body = (
    <>
      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-smoke">{label}</p>
      <p className={cn('mt-2 font-display text-4xl leading-none tabular-nums', toneClass)}>{value}</p>
      {hint && <p className="mt-2 text-xs text-mist">{hint}</p>}
    </>
  )
  const cls = 'block rounded-2xl border border-white/[0.07] bg-ink-850/70 p-5'
  return href ? (
    <Link href={href} className={cn(cls, 'transition-colors hover:border-gold-500/30')}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}

export function StatusBadge({ status }: { status: TransactionStatus }) {
  if (status === 'approved') return <Badge tone="green">Approved</Badge>
  if (status === 'rejected') return <Badge tone="red">Rejected</Badge>
  return <Badge tone="amber">Pending</Badge>
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 px-6 py-14 text-center">
      <p className="font-display text-2xl uppercase text-ivory/80">{title}</p>
      {children && <div className="mt-2 text-sm text-mist">{children}</div>}
    </div>
  )
}

export function Pagination({
  page,
  pageSize,
  total,
  hrefFor,
}: {
  page: number
  pageSize: number
  total: number
  hrefFor: (page: number) => string
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages <= 1) return null
  const linkCls =
    'inline-flex h-9 items-center gap-1 rounded-full border border-white/10 px-3 text-xs font-semibold text-ivory/80 hover:border-gold-500/40'
  return (
    <nav className="mt-6 flex items-center justify-between gap-3" aria-label="Pagination">
      <p className="text-xs text-smoke">
        Page {page} of {pages} · {total.toLocaleString('en-NG')} records
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link className={linkCls} href={hrefFor(page - 1)}>
            <ChevronLeft className="size-4" aria-hidden /> Previous
          </Link>
        ) : null}
        {page < pages ? (
          <Link className={linkCls} href={hrefFor(page + 1)}>
            Next <ChevronRight className="size-4" aria-hidden />
          </Link>
        ) : null}
      </div>
    </nav>
  )
}

export function SuperAdminOnly({ children }: { children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-sm text-mist">
      {children ?? 'Only a super admin can change these settings.'}
    </div>
  )
}
