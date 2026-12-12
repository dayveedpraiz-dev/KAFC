import { ArrowLeft, ExternalLink } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { deleteContestant } from '@/app/admin/actions/contestants'
import { ContestantForm } from '@/components/admin/contestant-form'
import { DeleteContestantButton } from '@/components/admin/delete-contestant-button'
import { AdminPageHeader, StatCard } from '@/components/admin/ui'
import { buttonClass } from '@/components/ui/button'
import { requireAdminPage } from '@/lib/auth'
import { getAdminContestant, listAllCategories, listPaymentAccounts, listTransactions } from '@/lib/data/admin'
import { formatNumber } from '@/lib/format'

export const metadata: Metadata = { title: 'Edit nominee' }

type Props = { params: Promise<{ id: string }> }

export default async function EditContestantPage({ params }: Props) {
  const admin = await requireAdminPage()
  const { id } = await params
  const contestant = await getAdminContestant(id)
  if (!contestant) notFound()
  const [categories, accounts, pending, all] = await Promise.all([
    listAllCategories(),
    listPaymentAccounts(),
    listTransactions({ status: 'pending', contestantId: id, pageSize: 1 }),
    listTransactions({ status: 'all', contestantId: id, pageSize: 1 }),
  ])

  return (
    <div className="space-y-6">
      <Link href="/admin/contestants" className="inline-flex items-center gap-2 text-sm font-semibold text-mist hover:text-gold-200">
        <ArrowLeft className="size-4" aria-hidden /> Nominees
      </Link>
      <AdminPageHeader
        title={contestant.name}
        description={`Created ${new Date(contestant.created_at).toLocaleDateString('en-NG')}`}
        actions={
          <>
            <Link href={`/nominees/${contestant.slug}`} target="_blank" className={buttonClass('subtle', 'sm')}>
              View public page <ExternalLink className="size-3.5" aria-hidden />
            </Link>
            <DeleteContestantButton action={deleteContestant.bind(null, contestant.id)} name={contestant.name} hasPayments={all.total > 0} />
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Approved votes" value={formatNumber(contestant.total_votes)} tone="gold" />
        <StatCard label="Pending payments" value={formatNumber(pending.total)} tone={pending.total ? 'amber' : 'default'} href={`/admin/payments?status=pending&contestant=${contestant.id}`} />
        <StatCard label="All submissions" value={formatNumber(all.total)} href={`/admin/payments?status=all&contestant=${contestant.id}`} />
      </div>
      <ContestantForm contestant={contestant} categories={categories} accounts={accounts} isSuperAdmin={admin.role === 'super_admin'} />
    </div>
  )
}
