import type { Metadata } from 'next'
import { CategoryManager } from '@/components/admin/category-manager'
import { AdminPageHeader } from '@/components/admin/ui'
import { requireAdminPage } from '@/lib/auth'
import { listAllCategories } from '@/lib/data/admin'

export const metadata: Metadata = { title: 'Categories' }

export default async function CategoriesPage() {
  await requireAdminPage()
  const categories = await listAllCategories()
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Categories"
        description="Award categories group nominees on the public site and leaderboard. Inactive categories are hidden from visitors."
      />
      <CategoryManager categories={categories} />
    </div>
  )
}
