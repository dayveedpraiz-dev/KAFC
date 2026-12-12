import type { Metadata } from 'next'
import Link from 'next/link'
import { AdminPageHeader, EmptyState, Pagination } from '@/components/admin/ui'
import { Badge } from '@/components/ui/primitives'
import { requireAdminPage } from '@/lib/auth'
import { listAudit } from '@/lib/data/admin'
import { formatDateTime } from '@/lib/format'

export const metadata: Metadata = { title: 'Audit log' }

type Props = { searchParams: Promise<{ page?: string; action?: string }> }
const PAGE_SIZE = 40

const ACTION_TONE: Record<string, 'green' | 'red' | 'gold' | 'neutral' | 'amber' | 'blue'> = {
  approve_payment: 'green',
  reject_payment: 'red',
}

function short(v: unknown): string {
  if (v === null || v === undefined || v === '') return '∅'
  const text = typeof v === 'object' ? JSON.stringify(v) : String(v)
  return text.length > 60 ? `${text.slice(0, 57)}…` : text
}

/** Human-readable summary of an audit entry's details. */
function summarize(details: Record<string, unknown>): string {
  const changes = details.changes as Record<string, { from: unknown; to: unknown }> | undefined
  if (changes) {
    return Object.entries(changes)
      .map(([k, c]) => `${k.replace(/_/g, ' ')}: ${short(c.from)} → ${short(c.to)}`)
      .join(' · ')
  }
  const record = details.record as Record<string, unknown> | undefined
  if (record) {
    const label = record.name ?? record.label ?? record.email ?? record.slug ?? record.id
    return `record: ${short(label)}`
  }
  const parts: string[] = []
  for (const key of ['reference_code', 'votes', 'amount', 'reason', 'note']) {
    const v = details[key]
    if (v === undefined || v === null || v === '') continue
    parts.push(`${key.replace(/_/g, ' ')}: ${short(v)}`)
  }
  return parts.join(' · ')
}

export default async function AuditPage({ searchParams }: Props) {
  await requireAdminPage()
  const sp = await searchParams
  const page = Math.max(1, Number.parseInt(sp.page ?? '1', 10) || 1)
  const action = sp.action && /^[a-z_]{3,40}$/.test(sp.action) ? sp.action : undefined
  const { rows, total } = await listAudit({ page, pageSize: PAGE_SIZE, action })
  const href = (p: number) => `/admin/audit?${new URLSearchParams({ ...(action ? { action } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Audit log"
        description="Every approval, rejection and change to nominees, accounts, settings and admins is recorded here automatically. Entries cannot be edited or deleted."
        actions={
          <div className="flex flex-wrap gap-2">
            {[undefined, 'approve_payment', 'reject_payment'].map((a) => (
              <Link
                key={a ?? 'all'}
                href={a ? `/admin/audit?action=${a}` : '/admin/audit'}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${action === a ? 'border-gold-400 bg-gold-500/15 text-gold-100' : 'border-white/10 text-ivory/70'}`}
              >
                {a ? a.replace('_', ' ') : 'All'}
              </Link>
            ))}
          </div>
        }
      />
      {rows.length === 0 ? (
        <EmptyState title="Nothing logged yet" />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-white/[0.07]">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-white/[0.03] text-[0.68rem] uppercase tracking-[0.18em] text-smoke">
              <tr>
                <th className="px-4 py-3 font-semibold">When</th>
                <th className="px-4 py-3 font-semibold">Who</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-mist">{formatDateTime(r.created_at)}</td>
                  <td className="px-4 py-3 text-xs">{r.actor_email ?? 'system'}</td>
                  <td className="px-4 py-3">
                    <Badge tone={ACTION_TONE[r.action] ?? 'neutral'}>{r.action.replace(/_/g, ' ')}</Badge>
                    <p className="mt-1 text-[0.7rem] text-smoke">{r.entity_type}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-ivory/80">
                    {r.entity_type === 'vote_transactions' && r.entity_id ? (
                      <Link href={`/admin/payments/${r.entity_id}`} className="text-gold-300 hover:underline">
                        {summarize(r.details) || r.entity_id}
                      </Link>
                    ) : (
                      summarize(r.details) || r.entity_id || '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} hrefFor={href} />
    </div>
  )
}
