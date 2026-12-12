'use client'

import { useRouter } from 'next/navigation'
import { ActionButton } from '@/components/admin/client'
import type { ActionResult } from '@/lib/types'

export function DeleteContestantButton({
  action,
  name,
  hasPayments,
}: {
  action: () => Promise<ActionResult>
  name: string
  hasPayments: boolean
}) {
  const router = useRouter()
  return (
    <ActionButton
      action={action}
      variant="danger"
      disabled={hasPayments}
      confirm={{
        title: `Delete ${name}?`,
        tone: 'danger',
        body: 'This permanently removes the nominee and their photo. Nominees with payment submissions cannot be deleted — deactivate them instead.',
      }}
      confirmLabel="Delete permanently"
      onDone={(r) => {
        if (r.ok) router.push('/admin/contestants')
      }}
    >
      {hasPayments ? 'Has payments — deactivate instead' : 'Delete'}
    </ActionButton>
  )
}
