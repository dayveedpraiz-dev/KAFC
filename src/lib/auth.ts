import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { isSupabaseConfigured } from '@/lib/env'
import { createSessionClient } from '@/lib/supabase/server'
import type { AdminUser } from '@/lib/types'

/**
 * Data Access Layer for administrators. The Supabase session is verified
 * with the Auth server (getUser), then the user must have an active row in
 * admin_users. Row level security enforces the same rule in the database.
 */
export const getCurrentAdmin = cache(async (): Promise<AdminUser | null> => {
  if (!isSupabaseConfigured()) {
    await connection()
    return null
  }
  const supabase = await createSessionClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase
    .from('admin_users')
    .select('user_id, email, full_name, role, is_active, created_at')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!data || !data.is_active) return null
  return data as AdminUser
})

/** For pages: redirect to the login screen when not an admin. */
export async function requireAdminPage(): Promise<AdminUser> {
  const admin = await getCurrentAdmin()
  if (!admin) redirect('/admin/login')
  return admin
}

/** For server actions: returns the admin or an error result. */
export async function authorizeAdmin(
  opts: { superAdmin?: boolean } = {},
): Promise<{ ok: true; admin: AdminUser } | { ok: false; error: string }> {
  const admin = await getCurrentAdmin()
  if (!admin) return { ok: false, error: 'Your session has expired. Please sign in again.' }
  if (opts.superAdmin && admin.role !== 'super_admin') {
    return { ok: false, error: 'Only a super admin can do that.' }
  }
  return { ok: true, admin }
}
