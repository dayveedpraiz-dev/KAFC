import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ContestantForm } from '@/components/admin/contestant-form'
import { AdminPageHeader } from '@/components/admin/ui'
import { requireAdminPage } from '@/lib/auth'
import { listAllCategories, listPaymentAccounts } from '@/lib/data/admin'

export const metadata: Metadata = { title: 'Add nominee' }

export default async function NewContestantPage() {
  const admin = await requireAdminPage()
  const [categories, accounts] = await Promise.all([listAllCategories(), listPaymentAccounts()])
  return (
    <div className="space-y-6">
      <Link href="/admin/contestants" className="inline-flex items-center gap-2 text-sm font-semibold text-mist hover:text-gold-200">
        <ArrowLeft className="size-4" aria-hidden /> Nominees
      </Link>
      <AdminPageHeader title="Add nominee" description="New nominees appear on the public site as soon as they are saved as visible." />
      <ContestantForm categories={categories} accounts={accounts} isSuperAdmin={admin.role === 'super_admin'} />
    </div>
  )
}
