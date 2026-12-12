'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { isSupabaseConfigured } from '@/lib/env'
import { createSessionClient } from '@/lib/supabase/server'

export type SignInState = { error?: string; email?: string }

const signInSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(200),
})

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  if (!isSupabaseConfigured()) {
    return { error: 'The platform is not connected to Supabase yet. Add the environment variables first.' }
  }
  const parsed = signInSchema.safeParse({ email: formData.get('email'), password: formData.get('password') })
  if (!parsed.success) return { error: 'Enter your e-mail address and password.', email: String(formData.get('email') ?? '') }

  const supabase = await createSessionClient()
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error || !data.user) {
    return { error: 'Incorrect e-mail or password.', email: parsed.data.email }
  }

  const { data: admin } = await supabase
    .from('admin_users')
    .select('is_active')
    .eq('user_id', data.user.id)
    .maybeSingle()
  if (!admin?.is_active) {
    await supabase.auth.signOut()
    return { error: 'This account does not have access to the admin dashboard.', email: parsed.data.email }
  }
  redirect('/admin')
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createSessionClient()
    await supabase.auth.signOut()
  }
  redirect('/admin/login')
}
