'use server'

import { authorizeAdmin } from '@/lib/auth'
import { afterMutation, formString } from '@/lib/admin/mutations'
import { friendlyDbError } from '@/lib/errors'
import { createSessionClient } from '@/lib/supabase/server'
import { createServiceClient, isServiceRoleConfigured } from '@/lib/supabase/service'
import type { ActionResult, AdminRole } from '@/lib/types'
import { fieldErrors, newAdminSchema } from '@/lib/validation'

async function findAuthUserIdByEmail(email: string): Promise<string | null> {
  const service = createServiceClient()
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await service.auth.admin.listUsers({ page, perPage: 200 })
    if (error) return null
    const match = data.users.find((u) => u.email?.toLowerCase() === email)
    if (match) return match.id
    if (data.users.length < 200) return null
  }
  return null
}

/**
 * Give someone admin access. The auth user is created (or reused) with the
 * service role on the server; the admin_users row is inserted with the
 * super admin's own session so RLS and the audit trigger record who did it.
 */
export async function createAdmin(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const auth = await authorizeAdmin({ superAdmin: true })
  if (!auth.ok) return auth
  if (!isServiceRoleConfigured()) {
    return { ok: false, error: 'SUPABASE_SERVICE_ROLE_KEY is not configured on the server.' }
  }
  const parsed = newAdminSchema.safeParse({
    email: formString(formData, 'email'),
    fullName: formString(formData, 'fullName'),
    role: formString(formData, 'role'),
    password: formString(formData, 'password'),
  })
  if (!parsed.success) {
    return { ok: false, error: 'Please correct the highlighted fields.', fieldErrors: fieldErrors(parsed.error) }
  }
  const v = parsed.data
  const service = createServiceClient()

  let userId = await findAuthUserIdByEmail(v.email)
  let createdUser = false
  if (!userId) {
    if (!v.password) {
      return {
        ok: false,
        error: 'Please correct the highlighted fields.',
        fieldErrors: { password: 'Set a temporary password (at least 10 characters) for someone new' },
      }
    }
    const { data, error } = await service.auth.admin.createUser({
      email: v.email,
      password: v.password,
      email_confirm: true,
      user_metadata: { full_name: v.fullName },
    })
    if (error || !data.user) return { ok: false, error: error?.message ?? 'Could not create the user.' }
    userId = data.user.id
    createdUser = true
  }

  const supabase = await createSessionClient()
  const { error } = await supabase
    .from('admin_users')
    .insert({ user_id: userId, email: v.email, full_name: v.fullName, role: v.role, is_active: true })
  if (error) {
    if (createdUser) await service.auth.admin.deleteUser(userId)
    return {
      ok: false,
      error: error.code === '23505' ? 'That person is already an administrator.' : friendlyDbError(error),
    }
  }
  afterMutation()
  return {
    ok: true,
    message: createdUser
      ? `${v.email} can now sign in with the temporary password. Ask them to change it under My account.`
      : `${v.email} already had a login, so they keep their existing password.`,
  }
}

export async function updateAdmin(
  userId: string,
  changes: { role?: AdminRole; isActive?: boolean },
): Promise<ActionResult> {
  const auth = await authorizeAdmin({ superAdmin: true })
  if (!auth.ok) return auth
  if (userId === auth.admin.user_id) return { ok: false, error: 'You cannot change your own access.' }
  const update: Record<string, unknown> = {}
  if (changes.role === 'admin' || changes.role === 'super_admin') update.role = changes.role
  if (typeof changes.isActive === 'boolean') update.is_active = changes.isActive
  if (Object.keys(update).length === 0) return { ok: false, error: 'Nothing to change.' }
  const supabase = await createSessionClient()
  const { error } = await supabase.from('admin_users').update(update).eq('user_id', userId)
  if (error) return { ok: false, error: friendlyDbError(error) }
  afterMutation()
  return { ok: true, message: 'Administrator updated.' }
}

export async function removeAdmin(userId: string): Promise<ActionResult> {
  const auth = await authorizeAdmin({ superAdmin: true })
  if (!auth.ok) return auth
  if (userId === auth.admin.user_id) return { ok: false, error: 'You cannot remove yourself.' }
  const supabase = await createSessionClient()
  const { error } = await supabase.from('admin_users').delete().eq('user_id', userId)
  if (error) return { ok: false, error: friendlyDbError(error) }
  afterMutation()
  return { ok: true, message: 'Admin access removed. Their login can no longer open the dashboard.' }
}
