'use server'

import { authorizeAdmin } from '@/lib/auth'
import { afterMutation, formBool, formString, isUuid } from '@/lib/admin/mutations'
import { friendlyDbError } from '@/lib/errors'
import { createSessionClient } from '@/lib/supabase/server'
import type { ActionResult } from '@/lib/types'
import { categorySchema, fieldErrors } from '@/lib/validation'

export async function saveCategory(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const auth = await authorizeAdmin()
  if (!auth.ok) return auth
  const id = formString(formData, 'id')
  if (id && !isUuid(id)) return { ok: false, error: 'Invalid category.' }
  const parsed = categorySchema.safeParse({
    name: formString(formData, 'name'),
    slug: formString(formData, 'slug'),
    description: formString(formData, 'description'),
    sortOrder: formString(formData, 'sortOrder') || '0',
    isActive: formBool(formData, 'isActive'),
  })
  if (!parsed.success) {
    return { ok: false, error: 'Please correct the highlighted fields.', fieldErrors: fieldErrors(parsed.error) }
  }
  const v = parsed.data
  const row = { name: v.name, slug: v.slug, description: v.description, sort_order: v.sortOrder, is_active: v.isActive }
  const supabase = await createSessionClient()
  const { error } = id
    ? await supabase.from('categories').update(row).eq('id', id)
    : await supabase.from('categories').insert(row)
  if (error) return { ok: false, error: friendlyDbError(error) }
  afterMutation()
  return { ok: true, message: id ? 'Category updated.' : 'Category added.' }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const auth = await authorizeAdmin()
  if (!auth.ok) return auth
  if (!isUuid(id)) return { ok: false, error: 'Invalid category.' }
  const supabase = await createSessionClient()
  const { error } = await supabase.from('categories').delete().eq('id', id)
  if (error) return { ok: false, error: friendlyDbError(error) }
  afterMutation()
  return { ok: true, message: 'Category deleted. Its nominees are now uncategorised.' }
}
