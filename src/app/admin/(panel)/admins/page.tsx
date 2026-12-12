import type { Metadata } from 'next'
import { AddAdminForm, AdminRow } from '@/components/admin/admin-users'
import { AdminPageHeader, Panel, SuperAdminOnly } from '@/components/admin/ui'
import { requireAdminPage } from '@/lib/auth'
import { listAdmins } from '@/lib/data/admin'

export const metadata: Metadata = { title: 'Administrators' }

export default async function AdminsPage() {
  const me = await requireAdminPage()
  if (me.role !== 'super_admin') {
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Administrators" />
        <SuperAdminOnly>Only super admins can manage administrators.</SuperAdminOnly>
      </div>
    )
  }
  const admins = await listAdmins()
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Administrators"
        description="Admins can review payments and manage nominees. Super admins can also manage bank accounts, settings and other admins. At least one active super admin must always remain."
      />
      <div className="grid gap-6 grid-cols-1 xl:grid-cols-12">
        <Panel title="Team" className="xl:col-span-8">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="text-[0.68rem] uppercase tracking-[0.18em] text-smoke">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Person</th>
                  <th className="py-2 pr-4 font-semibold">Role</th>
                  <th className="py-2 pr-4 font-semibold">Status</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {admins.map((a) => (
                  <AdminRow key={a.user_id} user={a} isSelf={a.user_id === me.user_id} />
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Add administrator" className="xl:col-span-4">
          <AddAdminForm />
        </Panel>
      </div>
    </div>
  )
}
