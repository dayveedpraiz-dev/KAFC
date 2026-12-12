'use server'

import { createClient } from '@supabase/supabase-js'
import { authorizeAdmin } from '@/lib/auth'
import { getSupabasePublicEnv } from '@/lib/env'
import { createSessionClient } from '@/lib/supabase/server'
import type { ActionResult } from '@/lib/types'
import { changePasswordSchema, fieldErrors } from '@/lib/validation'

const raw = (formData: FormData, name: string) => {
  const v = formData.get(name)
  return typeof v === 'string' ? v : '' // passwords are never trimmed
}

/**
 * Change the signed-in administrator's own password. The current password
 * is checked first (on a throwaway client that never touches the session
 * cookies), so an unattended signed-in browser cannot be used to lock the
 * owner out.
 */
export async function changePassword(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const auth = await authorizeAdmin()
  if (!auth.ok) return auth
  const parsed = changePasswordSchema.safeParse({
    currentPassword: raw(formData, 'currentPassword'),
    newPassword: raw(formData, 'newPassword'),
    confirmPassword: raw(formData, 'confirmPassword'),
  })
  if (!parsed.success) {
    return { ok: false, error: 'Please correct the highlighted fields.', fieldErrors: fieldErrors(parsed.error) }
  }
  const v = parsed.data

  const env = getSupabasePublicEnv()
  if (!env) return { ok: false, error: 'Supabase is not configured.' }
  const supabase = await createSessionClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user?.email) return { ok: false, error: 'Your session has expired. Please sign in again.' }

  const verifier = createClient(env.url, env.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { error: checkError } = await verifier.auth.signInWithPassword({ email: user.email, password: v.currentPassword })
  if (checkError) {
    return {
      ok: false,
      error: 'Please correct the highlighted fields.',
      fieldErrors: { currentPassword: 'That is not your current password' },
    }
  }
  // End only the throwaway session; 'global' would also sign this browser out.
  await verifier.auth.signOut({ scope: 'local' })

  const { error } = await supabase.auth.updateUser({ password: v.newPassword })
  if (error) return { ok: false, error: `Could not change the password: ${error.message}` }
  return { ok: true, message: 'Password changed. Use the new one next time you sign in.' }
}
