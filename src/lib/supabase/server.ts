import 'server-only'
import { io } from 'next/cache'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { BackendNotConfiguredError, getSupabasePublicEnv } from '@/lib/env'

/**
 * Cookie-backed client that acts as the signed-in user (admins).
 * Every query runs under that user's row level security.
 */
export async function createSessionClient(): Promise<SupabaseClient> {
  // Read cookies first so callers are always treated as request-time work.
  const cookieStore = await cookies()
  // Partial Prefetching can resolve cookies() while prerendering, and the
  // auth client reads the clock (session expiry): keep the rest per-request.
  await io()
  const env = getSupabasePublicEnv()
  if (!env) throw new BackendNotConfiguredError()
  return createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Called from a Server Component: the proxy refreshes the session instead.
        }
      },
    },
  })
}

/**
 * Anonymous client for public reads (nominees, leaderboard, settings).
 * Uses the publishable/anon key and never touches cookies.
 */
export function createPublicClient(): SupabaseClient {
  const env = getSupabasePublicEnv()
  if (!env) throw new BackendNotConfiguredError()
  return createClient(env.url, env.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}
