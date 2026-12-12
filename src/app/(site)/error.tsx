'use client'

import { useEffect } from 'react'
import { Button, ButtonLink } from '@/components/ui/button'
import { Container } from '@/components/ui/primitives'

export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-ember-300">Something went wrong</p>
      <h1 className="mt-4 font-display text-5xl uppercase">We lost the signal</h1>
      <p className="mt-3 max-w-md text-mist">
        We couldn’t load this page right now. Please try again in a moment. Your votes and payments are not affected.
      </p>
      {error.digest && <p className="mt-2 font-mono text-xs text-smoke">Error ID: {error.digest}</p>}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button variant="gold" onClick={reset}>
          Try again
        </Button>
        <ButtonLink href="/" variant="subtle">
          Back home
        </ButtonLink>
      </div>
    </Container>
  )
}
