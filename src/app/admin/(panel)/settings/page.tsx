import type { Metadata } from 'next'
import { SettingsForm } from '@/components/admin/settings-form'
import { AdminPageHeader, SuperAdminOnly } from '@/components/admin/ui'
import { requireAdminPage } from '@/lib/auth'
import { getAdminSettings } from '@/lib/data/admin'

export const metadata: Metadata = { title: 'Settings' }

export default async function SettingsPage() {
  const admin = await requireAdminPage()
  if (admin.role !== 'super_admin') {
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Settings" />
        <SuperAdminOnly />
      </div>
    )
  }
  const settings = await getAdminSettings()
  return (
    <div className="space-y-6">
      <AdminPageHeader title="Settings" description="Competition details, pricing and contact links shown on the public site. Voting open/close lives on the Results page." />
      <SettingsForm settings={settings} />
    </div>
  )
}
