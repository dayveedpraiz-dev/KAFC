import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { BackendNotConfiguredError, getSupabasePublicEnv } from '@/lib/env'

/**
 * Service-role client. SERVER ONLY — bypasses row level security.
 * Used for exactly three things:
 *   1. storing a voter's receipt in the private `receipts` bucket,
 *   2. calling submit_vote_transaction() (which re-validates everything),
 *   3. creating auth users for new administrators.
 * The key is never exposed to the browser (no NEXT_PUBLIC_ prefix, and this
 * module imports 'server-only').
 */
export function createServiceClient(): SupabaseClient {
  const env = getSupabasePublicEnv()
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!env || !serviceKey) throw new BackendNotConfiguredError()
  return createClient(env.url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}

export function isServiceRoleConfigured(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) && getSupabasePublicEnv() !== null
}
