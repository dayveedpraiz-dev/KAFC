'use client'

import { CircleCheck, CircleX } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { approvePayment, rejectPayment } from '@/app/admin/actions/payments'
import { ConfirmDialog } from '@/components/admin/client'
import { Button } from '@/components/ui/button'
import { Label, Textarea } from '@/components/ui/primitives'
import { cn } from '@/lib/cn'
import { formatNaira, formatNumber } from '@/lib/format'

const QUICK_REASONS = [
  'Payment not found in the receiving account',
  'Amount received does not match the votes selected',
  'Paid into the wrong account',
  'Receipt is unclear or incomplete',
  'Duplicate or reused receipt',
]

export function ReviewPanel({
  transactionId,
  contestantName,
  votes,
  amount,
  accountLabel,
  approveBlocked,
}: {
  transactionId: string
  contestantName: string
  votes: number
  amount: number
  accountLabel: string
  approveBlocked?: string | null
}) {
  const router = useRouter()
  const [mode, setMode] = useState<'approve' | 'reject' | null>(null)
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')
  const [pending, start] = useTransition()

  function submit() {
    start(async () => {
      const result = mode === 'approve' ? await approvePayment(transactionId, note) : await rejectPayment(transactionId, reason)
      if (result.ok) {
        toast.success(result.message ?? 'Saved')
        setMode(null)
      } else {
        toast.error(result.error)
      }
      router.refresh()
    })
  }

  return (
    <div className="space-y-4">
      {approveBlocked && <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">{approveBlocked}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Button type="button" variant="gold" size="lg" disabled={Boolean(approveBlocked) || pending} onClick={() => setMode('approve')}>
          <CircleCheck className="size-5" aria-hidden /> Approve
        </Button>
        <Button type="button" variant="danger" size="lg" disabled={pending} onClick={() => setMode('reject')}>
          <CircleX className="size-5" aria-hidden /> Reject
        </Button>
      </div>
      <p className="text-xs leading-relaxed text-smoke">
        Approve only after confirming {formatNaira(amount)} arrived in {accountLabel}. Approval is final and adds the votes
        immediately; it cannot be applied twice.
      </p>

      <ConfirmDialog
        open={mode === 'approve'}
        title="Approve payment?"
        confirmLabel={`Add ${formatNumber(votes)} votes`}
        pending={pending}
        onCancel={() => setMode(null)}
        onConfirm={submit}
        body={
          <>
            This adds <strong className="text-ivory">{formatNumber(votes)} votes</strong> to{' '}
            <strong className="text-ivory">{contestantName}</strong> for a payment of {formatNaira(amount)} into {accountLabel}.
          </>
        }
      >
        <div className="mt-4">
          <Label htmlFor="approve-note">Internal note (optional)</Label>
          <Textarea id="approve-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className="min-h-20" />
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={mode === 'reject'}
        title="Reject payment?"
        tone="danger"
        confirmLabel="Reject payment"
        pending={pending}
        onCancel={() => setMode(null)}
        onConfirm={() => {
          if (reason.trim().length < 3) {
            toast.error('Please give a reason. The voter will see it when tracking their vote.')
            return
          }
          submit()
        }}
        body="No votes will be added. The voter sees this reason on the Track my vote page."
      >
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setReason(r)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-semibold',
                reason === r ? 'border-ember-400 bg-ember-500/15 text-ember-300' : 'border-white/10 text-ivory/70 hover:border-white/25',
              )}
            >
              {r}
            </button>
          ))}
        </div>
        <div className="mt-3">
          <Label htmlFor="reject-reason">Reason</Label>
          <Textarea id="reject-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} className="min-h-20" required />
        </div>
      </ConfirmDialog>
    </div>
  )
}
