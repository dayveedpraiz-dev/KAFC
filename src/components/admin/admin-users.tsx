'use client'

import { useRouter } from 'next/navigation'
import { useActionState, useCallback, useState } from 'react'
import { createAdmin, removeAdmin, updateAdmin } from '@/app/admin/actions/admins'
import { ActionButton, useActionToast } from '@/components/admin/client'
import { Button } from '@/components/ui/button'
import { Badge, Field, Input, Select } from '@/components/ui/primitives'
import type { ActionResult, AdminUser } from '@/lib/types'
import { submitWithoutReset } from '@/lib/submit-without-reset'

export function AddAdminForm() {
  const router = useRouter()
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(createAdmin, null)
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {}
  const [formKey, setFormKey] = useState(0)
  const success = useCallback(() => {
    setFormKey((k) => k + 1)
    router.refresh()
  }, [router])
  useActionToast(state, success)
  return (
    <form key={formKey} action={action} onSubmit={submitWithoutReset(action)} className="space-y-4">
      <Field label="E-mail" htmlFor="admin-email" error={errors.email}>
        <Input id="admin-email" name="email" type="email" required autoComplete="off" />
      </Field>
      <Field label="Full name" htmlFor="admin-name" optional error={errors.fullName}>
        <Input id="admin-name" name="fullName" autoComplete="off" />
      </Field>
      <Field label="Role" htmlFor="admin-role" error={errors.role}>
        <Select id="admin-role" name="role" defaultValue="admin">
          <option value="admin">Admin — review payments, manage nominees</option>
          <option value="super_admin">Super admin — also accounts, settings, admins</option>
        </Select>
      </Field>
      <Field
        label="Temporary password"
        htmlFor="admin-password"
        error={errors.password}
        hint="Needed for someone new. Share it privately; they change it under My account after signing in. Not used if the person already has a login."
      >
        <Input id="admin-password" name="password" type="password" minLength={10} autoComplete="new-password" />
      </Field>
      <Button type="submit" variant="gold" size="sm" loading={pending}>
        Add administrator
      </Button>
    </form>
  )
}

export function AdminRow({ user, isSelf }: { user: AdminUser; isSelf: boolean }) {
  return (
    <tr className={user.is_active ? '' : 'opacity-60'}>
      <td className="py-3 pr-4">
        <p className="font-semibold">
          {user.full_name || user.email} {isSelf && <Badge className="ml-1">You</Badge>}
        </p>
        <p className="text-xs text-smoke">{user.email}</p>
      </td>
      <td className="py-3 pr-4">
        {user.role === 'super_admin' ? <Badge tone="gold">Super admin</Badge> : <Badge tone="blue">Admin</Badge>}
      </td>
      <td className="py-3 pr-4">{user.is_active ? <Badge tone="green">Active</Badge> : <Badge tone="red">Suspended</Badge>}</td>
      <td className="py-3">
        {!isSelf && (
          <div className="flex flex-wrap justify-end gap-2">
            <ActionButton
              action={updateAdmin.bind(null, user.user_id, { role: user.role === 'super_admin' ? 'admin' : 'super_admin' })}
              variant="ghost"
              confirm={{
                title: user.role === 'super_admin' ? 'Make regular admin?' : 'Make super admin?',
                body:
                  user.role === 'super_admin'
                    ? 'They will lose access to bank accounts, settings and administrator management.'
                    : 'They will be able to change bank accounts, settings and administrators.',
              }}
            >
              {user.role === 'super_admin' ? 'Make admin' : 'Make super admin'}
            </ActionButton>
            <ActionButton action={updateAdmin.bind(null, user.user_id, { isActive: !user.is_active })} variant="subtle">
              {user.is_active ? 'Suspend' : 'Reactivate'}
            </ActionButton>
            <ActionButton
              action={removeAdmin.bind(null, user.user_id)}
              variant="danger"
              confirm={{ title: 'Remove admin access?', tone: 'danger', body: `${user.email} will no longer be able to open the dashboard.` }}
              confirmLabel="Remove"
            >
              Remove
            </ActionButton>
          </div>
        )}
      </td>
    </tr>
  )
}
