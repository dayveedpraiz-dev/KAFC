import { Plus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { setContestantActive } from '@/app/admin/actions/contestants'
import { ActionButton } from '@/components/admin/client'
import { AdminPageHeader, EmptyState } from '@/components/admin/ui'
import { NomineePhoto } from '@/components/site/nominee-card'
import { buttonClass } from '@/components/ui/button'
import { Badge } from '@/components/ui/primitives'
import { requireAdminPage } from '@/lib/auth'
import { listAdminContestants, listPaymentAccounts } from '@/lib/data/admin'
import { formatNumber } from '@/lib/format'

export const metadata: Metadata = { title: 'Nominees' }

export default async function ContestantsPage() {
  await requireAdminPage()
  const [contestants, accounts] = await Promise.all([listAdminContestants(), listPaymentAccounts()])
  const accountById = new Map(accounts.map((a) => [a.id, a]))
  const defaultAccount = accounts.find((a) => a.is_default)

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Nominees"
        description="Add, edit, hide or remove nominees. Changes appear on the public site immediately."
        actions={
          <Link href="/admin/contestants/new" className={buttonClass('gold', 'sm')}>
            <Plus className="size-4" aria-hidden /> Add nominee
          </Link>
        }
      />
      {contestants.length === 0 ? (
        <EmptyState title="No nominees yet">Add the first nominee to open voting.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-white/[0.07]">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-white/[0.03] text-[0.68rem] uppercase tracking-[0.18em] text-smoke">
              <tr>
                <th className="px-4 py-3 font-semibold">Nominee</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 text-right font-semibold">Votes</th>
                <th className="px-4 py-3 font-semibold">Payment account</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {contestants.map((c) => {
                const assigned = c.payment_account_id ? accountById.get(c.payment_account_id) : null
                const account = assigned ?? defaultAccount
                return (
                  <tr key={c.id} className={c.is_active ? '' : 'opacity-60'}>
                    <td className="px-4 py-3">
                      <Link href={`/admin/contestants/${c.id}`} className="flex items-center gap-3 hover:text-gold-200">
                        <span className="relative size-11 shrink-0 overflow-hidden rounded-lg">
                          <NomineePhoto contestant={c} sizes="44px" />
                        </span>
                        <span>
                          <span className="block font-semibold">{c.name}</span>
                          <span className="block text-xs text-smoke">/{c.slug}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-mist">{c.category?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-right font-display text-lg tabular-nums">{formatNumber(c.total_votes)}</td>
                    <td className="px-4 py-3 text-xs">
                      {account ? (
                        <>
                          <p className="font-semibold text-ivory/85">
                            {account.bank_name} {account.account_number}
                          </p>
                          <p className="text-smoke">
                            {assigned ? 'Exclusive assignment' : 'Default account'}
                            {account.is_active ? '' : ' · INACTIVE'}
                          </p>
                        </>
                      ) : (
                        <span className="text-ember-300">No account</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {c.is_active ? <Badge tone="green">Visible</Badge> : <Badge>Hidden</Badge>}
                        {c.is_featured && <Badge tone="gold">Featured</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Link href={`/admin/contestants/${c.id}`} className={buttonClass('subtle', 'sm')}>
                          Edit
                        </Link>
                        <ActionButton action={setContestantActive.bind(null, c.id, !c.is_active)} variant="ghost">
                          {c.is_active ? 'Hide' : 'Show'}
                        </ActionButton>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
