'use server'

import { authorizeAdmin } from '@/lib/auth'
import { afterMutation, formBool, formString, isUuid } from '@/lib/admin/mutations'
import { friendlyDbError } from '@/lib/errors'
import { createSessionClient } from '@/lib/supabase/server'
import type { ActionResult } from '@/lib/types'
import { fieldErrors, paymentAccountSchema } from '@/lib/validation'

/** Bank account management is restricted to super admins. */

export async function savePaymentAccount(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const auth = await authorizeAdmin({ superAdmin: true })
  if (!auth.ok) return auth
  const id = formString(formData, 'id')
  if (id && !isUuid(id)) return { ok: false, error: 'Invalid account.' }
  const parsed = paymentAccountSchema.safeParse({
    label: formString(formData, 'label'),
    bankName: formString(formData, 'bankName'),
    accountNumber: formString(formData, 'accountNumber')?.replace(/\s/g, ''),
    accountName: formString(formData, 'accountName'),
    notes: formString(formData, 'notes'),
    isActive: formBool(formData, 'isActive'),
  })
  if (!parsed.success) {
    return { ok: false, error: 'Please correct the highlighted fields.', fieldErrors: fieldErrors(parsed.error) }
  }
  const v = parsed.data
  const row = {
    label: v.label,
    bank_name: v.bankName,
    account_number: v.accountNumber,
    account_name: v.accountName,
    notes: v.notes,
    is_active: v.isActive,
  }
  const supabase = await createSessionClient()
  const { error } = id
    ? await supabase.from('payment_accounts').update(row).eq('id', id)
    : await supabase.from('payment_accounts').insert(row)
  if (error) return { ok: false, error: friendlyDbError(error) }
  afterMutation()
  return { ok: true, message: id ? 'Account updated.' : 'Account added.' }
}

export async function setDefaultPaymentAccount(id: string): Promise<ActionResult> {
  const auth = await authorizeAdmin({ superAdmin: true })
  if (!auth.ok) return auth
  if (!isUuid(id)) return { ok: false, error: 'Invalid account.' }
  const supabase = await createSessionClient()
  const { error } = await supabase.rpc('admin_set_default_payment_account', { p_account_id: id })
  if (error) return { ok: false, error: friendlyDbError(error) }
  afterMutation()
  return { ok: true, message: 'Default account updated. Nominees without a specific account now use it.' }
}

export async function deletePaymentAccount(id: string): Promise<ActionResult> {
  const auth = await authorizeAdmin({ superAdmin: true })
  if (!auth.ok) return auth
  if (!isUuid(id)) return { ok: false, error: 'Invalid account.' }
  const supabase = await createSessionClient()
  const { error } = await supabase.from('payment_accounts').delete().eq('id', id)
  if (error) {
    if (error.code === '23503') {
      return {
        ok: false,
        error: 'This account is assigned to nominees or used by past payments. Deactivate it or reassign nominees instead.',
      }
    }
    return { ok: false, error: friendlyDbError(error) }
  }
  afterMutation()
  return { ok: true, message: 'Account deleted.' }
}

/** Assign a nominee to a specific account, or back to the default ('default'). */
export async function assignPaymentAccount(contestantId: string, accountId: string): Promise<ActionResult> {
  const auth = await authorizeAdmin({ superAdmin: true })
  if (!auth.ok) return auth
  if (!isUuid(contestantId)) return { ok: false, error: 'Invalid nominee.' }
  if (accountId !== 'default' && !isUuid(accountId)) return { ok: false, error: 'Invalid account.' }
  const supabase = await createSessionClient()
  const { error } = await supabase
    .from('contestants')
    .update({ payment_account_id: accountId === 'default' ? null : accountId })
    .eq('id', contestantId)
  if (error) return { ok: false, error: friendlyDbError(error) }
  afterMutation()
  return { ok: true, message: 'Payment account assignment saved.' }
}
