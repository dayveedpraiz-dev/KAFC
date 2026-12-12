import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { FullLogo } from '@/components/brand/logo'
import { Alert } from '@/components/ui/primitives'
import { getCurrentAdmin } from '@/lib/auth'
import { isSupabaseConfigured } from '@/lib/env'
import { LoginForm } from './login-form'

export const metadata: Metadata = { title: 'Sign in' }

async function RedirectIfSignedIn() {
  const admin = await getCurrentAdmin().catch(() => null)
  if (admin) redirect('/admin')
  return null
}

export default function AdminLoginPage() {
  const configured = isSupabaseConfigured()
  return (
    <main className="grain relative flex min-h-dvh items-center justify-center overflow-clip px-5 py-16">
      <div className="pointer-events-none absolute -top-40 left-1/2 size-[40rem] -translate-x-1/2 rounded-full bg-gold-500/[0.12] blur-[120px]" aria-hidden />
      <div className="relative w-full max-w-md">
        <div className="flex justify-center">
          <FullLogo className="w-64" />
        </div>
        <div className="mt-10 rounded-3xl border border-white/[0.08] bg-ink-850/90 p-8 shadow-2xl backdrop-blur">
          <h1 className="font-display text-3xl uppercase">Admin sign in</h1>
          <p className="mt-1 text-sm text-mist">Authorised competition staff only.</p>
          <div className="mt-6">
            {configured ? (
              <>
                <Suspense fallback={null}>
                  <RedirectIfSignedIn />
                </Suspense>
                <LoginForm />
              </>
            ) : (
              <Alert tone="gold" title="Supabase is not configured">
                Add <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> and{' '}
                <code>SUPABASE_SERVICE_ROLE_KEY</code> to the environment (see README), then create the first super admin with{' '}
                <code>npm run create-admin</code>.
              </Alert>
            )}
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-smoke">
          <Link href="/" className="hover:text-gold-200">
            ← Back to the voting site
          </Link>
        </p>
      </div>
    </main>
  )
}
