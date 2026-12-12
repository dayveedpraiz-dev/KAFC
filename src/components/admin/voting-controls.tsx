'use client'

import { useRouter } from 'next/navigation'
import { useActionState, useCallback } from 'react'
import { saveVotingSchedule, setResultsPublished } from '@/app/admin/actions/settings'
import { ActionButton, useActionToast } from '@/components/admin/client'
import { Button } from '@/components/ui/button'
import { Field, Input, Toggle } from '@/components/ui/primitives'
import type { ActionResult } from '@/lib/types'
import { submitWithoutReset } from '@/lib/submit-without-reset'

export function VotingScheduleForm({
  votingOpen,
  startsAt,
  closesAt,
  disabled,
}: {
  votingOpen: boolean
  startsAt: string
  closesAt: string
  disabled?: boolean
}) {
  const router = useRouter()
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveVotingSchedule, null)
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {}
  const refresh = useCallback(() => router.refresh(), [router])
  useActionToast(state, refresh)
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="space-y-5">
      <Toggle
        name="votingOpen"
        label="Accept new votes"
        description="Master switch. When off, the vote pages show a closed notice and the server refuses submissions."
        defaultChecked={votingOpen}
        disabled={disabled}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Opens at (WAT)" htmlFor="votingStartsAt" optional error={errors.votingStartsAt} hint="Leave empty to open immediately.">
          <Input id="votingStartsAt" name="votingStartsAt" type="datetime-local" defaultValue={startsAt} disabled={disabled} />
        </Field>
        <Field label="Closes at (WAT)" htmlFor="votingClosesAt" optional error={errors.votingClosesAt} hint="Voting stops automatically at this time.">
          <Input id="votingClosesAt" name="votingClosesAt" type="datetime-local" defaultValue={closesAt} disabled={disabled} />
        </Field>
      </div>
      <Button type="submit" variant="gold" size="sm" loading={pending} disabled={disabled}>
        Save voting schedule
      </Button>
    </form>
  )
}

export function PublishResultsButton({ published, pendingCount }: { published: boolean; pendingCount: number }) {
  return published ? (
    <ActionButton
      action={setResultsPublished.bind(null, false)}
      variant="outline"
      size="md"
      confirm={{
        title: 'Unpublish results?',
        body: 'The leaderboard goes back to “live” wording and payments can be approved again. Voting stays closed until you reopen it.',
      }}
      confirmLabel="Unpublish"
    >
      Unpublish results
    </ActionButton>
  ) : (
    <ActionButton
      action={setResultsPublished.bind(null, true)}
      variant="vote"
      size="md"
      confirm={{
        title: 'Publish final results?',
        tone: 'danger',
        body:
          pendingCount > 0
            ? `${pendingCount} payment(s) are still pending. Publishing closes voting and blocks further approvals, so those payments would not count unless you unpublish later.`
            : 'This closes voting and marks the current leaderboard as the official final result.',
      }}
      confirmLabel="Publish results"
    >
      Publish final results
    </ActionButton>
  )
}
