import type { Metadata } from 'next'
import { ChangePasswordForm } from '@/components/admin/account-form'
import { AdminPageHeader, Panel } from '@/components/admin/ui'
import { requireAdminPage } from '@/lib/auth'

export const metadata: Metadata = { title: 'My account' }

export default async function AccountPage() {
  const admin = await requireAdminPage()
  return (
    <div className="space-y-6">
      <AdminPageHeader title="My account" description="Your sign-in details. If you were given a temporary password, change it here." />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel title="Profile" className="xl:col-span-5">
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-smoke">Name</dt>
              <dd className="mt-1 text-ivory">{admin.full_name || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-smoke">E-mail</dt>
              <dd className="mt-1 break-all text-ivory">{admin.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-smoke">Role</dt>
              <dd className="mt-1 text-gold-200">{admin.role === 'super_admin' ? 'Super admin' : 'Admin'}</dd>
            </div>
          </dl>
          <p className="mt-5 text-xs text-smoke">A super admin can change names and roles under Administrators.</p>
        </Panel>
        <Panel title="Change password" className="xl:col-span-7">
          <ChangePasswordForm email={admin.email} />
        </Panel>
      </div>
    </div>
  )
}
