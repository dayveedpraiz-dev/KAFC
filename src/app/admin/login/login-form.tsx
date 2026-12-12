'use client'

import { useActionState } from 'react'
import { signIn, type SignInState } from '@/app/admin/actions/auth'
import { Button } from '@/components/ui/button'
import { Alert, Field, Input } from '@/components/ui/primitives'
import { submitWithoutReset } from '@/lib/submit-without-reset'

export function LoginForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, {})
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="space-y-5">
      {state.error && <Alert tone="red">{state.error}</Alert>}
      <Field label="E-mail" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="username" required defaultValue={state.email} />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Button type="submit" variant="gold" className="w-full" loading={pending}>
        Sign in
      </Button>
    </form>
  )
}
