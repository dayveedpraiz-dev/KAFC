'use server'

import { authorizeAdmin } from '@/lib/auth'
import { afterMutation, isUuid } from '@/lib/admin/mutations'
import { friendlyDbError } from '@/lib/errors'
import { createSessionClient } from '@/lib/supabase/server'
import type { ActionResult } from '@/lib/types'

/**
 * Approve a pending payment. All the rules (admin only, pending only, no
 * self-approval, no duplicate bank reference, credit exactly once) are
 * enforced inside admin_approve_transaction under a row lock.
 */
export async function approvePayment(transactionId: string, note: string): Promise<ActionResult> {
  const auth = await authorizeAdmin()
  if (!auth.ok) return auth
  if (!isUuid(transactionId)) return { ok: false, error: 'Invalid payment.' }

  const supabase = await createSessionClient()
  const { data, error } = await supabase.rpc('admin_approve_transaction', {
    p_transaction_id: transactionId,
    p_note: note.trim().slice(0, 500) || null,
  })
  if (error) return { ok: false, error: friendlyDbError(error) }
  afterMutation()
  const votes = Number((data as { votes?: number } | null)?.votes ?? 0)
  return { ok: true, message: `Approved — ${votes.toLocaleString('en-NG')} vote${votes === 1 ? '' : 's'} added.` }
}

export async function rejectPayment(transactionId: string, reason: string): Promise<ActionResult> {
  const auth = await authorizeAdmin()
  if (!auth.ok) return auth
  if (!isUuid(transactionId)) return { ok: false, error: 'Invalid payment.' }
  const trimmed = reason.trim()
  if (trimmed.length < 3) return { ok: false, error: 'Please give a reason for rejecting this payment.' }

  const supabase = await createSessionClient()
  const { error } = await supabase.rpc('admin_reject_transaction', {
    p_transaction_id: transactionId,
    p_reason: trimmed.slice(0, 500),
  })
  if (error) return { ok: false, error: friendlyDbError(error) }
  afterMutation()
  return { ok: true, message: 'Payment rejected. No votes were added.' }
}
