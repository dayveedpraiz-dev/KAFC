'use client'

import { useActionState, useCallback, useState } from 'react'
import { changePassword } from '@/app/admin/actions/account'
import { useActionToast } from '@/components/admin/client'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/primitives'
import { submitWithoutReset } from '@/lib/submit-without-reset'
import type { ActionResult } from '@/lib/types'

export function ChangePasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(changePassword, null)
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {}
  const [formKey, setFormKey] = useState(0)
  const cleared = useCallback(() => setFormKey((k) => k + 1), [])
  useActionToast(state, cleared)
  return (
    <form key={formKey} action={action} onSubmit={submitWithoutReset(action)} className="max-w-md space-y-4">
      {/* Lets password managers file the new password under the right login. */}
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      <Field label="Current password" htmlFor="current-password" error={errors.currentPassword}>
        <Input id="current-password" name="currentPassword" type="password" required autoComplete="current-password" />
      </Field>
      <Field label="New password" htmlFor="new-password" error={errors.newPassword} hint="At least 10 characters.">
        <Input id="new-password" name="newPassword" type="password" required minLength={10} maxLength={72} autoComplete="new-password" />
      </Field>
      <Field label="Repeat new password" htmlFor="confirm-password" error={errors.confirmPassword}>
        <Input id="confirm-password" name="confirmPassword" type="password" required autoComplete="new-password" />
      </Field>
      <Button type="submit" variant="gold" size="sm" loading={pending}>
        Change password
      </Button>
    </form>
  )
}
