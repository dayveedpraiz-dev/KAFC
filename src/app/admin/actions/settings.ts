'use server'

import { authorizeAdmin } from '@/lib/auth'
import { afterMutation, formBool, formString } from '@/lib/admin/mutations'
import { friendlyDbError } from '@/lib/errors'
import { fromLagosInputValue } from '@/lib/format'
import { createSessionClient } from '@/lib/supabase/server'
import type { ActionResult } from '@/lib/types'
import { fieldErrors, settingsSchema } from '@/lib/validation'

/** Competition settings are writable by super admins only (RLS agrees). */

export async function saveSettings(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const auth = await authorizeAdmin({ superAdmin: true })
  if (!auth.ok) return auth
  const parsed = settingsSchema.safeParse({
    competitionName: formString(formData, 'competitionName'),
    shortName: formString(formData, 'shortName'),
    tagline: formString(formData, 'tagline'),
    announcement: formString(formData, 'announcement'),
    votePrice: formString(formData, 'votePrice'),
    minVotes: formString(formData, 'minVotes'),
    maxVotes: formString(formData, 'maxVotes'),
    whatsappNumber: formString(formData, 'whatsappNumber'),
    contactEmail: formString(formData, 'contactEmail'),
    contactPhone: formString(formData, 'contactPhone'),
    instagramUrl: formString(formData, 'instagramUrl'),
    facebookUrl: formString(formData, 'facebookUrl'),
    xUrl: formString(formData, 'xUrl'),
    tiktokUrl: formString(formData, 'tiktokUrl'),
    youtubeUrl: formString(formData, 'youtubeUrl'),
  })
  if (!parsed.success) {
    return { ok: false, error: 'Please correct the highlighted fields.', fieldErrors: fieldErrors(parsed.error) }
  }
  const v = parsed.data
  const supabase = await createSessionClient()
  const { error } = await supabase
    .from('competition_settings')
    .update({
      competition_name: v.competitionName,
      short_name: v.shortName,
      tagline: v.tagline,
      announcement: v.announcement,
      vote_price: v.votePrice,
      min_votes: v.minVotes,
      max_votes_per_transaction: v.maxVotes,
      whatsapp_number: v.whatsappNumber,
      contact_email: v.contactEmail,
      contact_phone: v.contactPhone,
      instagram_url: v.instagramUrl,
      facebook_url: v.facebookUrl,
      x_url: v.xUrl,
      tiktok_url: v.tiktokUrl,
      youtube_url: v.youtubeUrl,
    })
    .eq('id', 1)
  if (error) return { ok: false, error: friendlyDbError(error) }
  afterMutation()
  return { ok: true, message: 'Settings saved.' }
}

export async function saveVotingSchedule(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const auth = await authorizeAdmin({ superAdmin: true })
  if (!auth.ok) return auth
  const startsRaw = formString(formData, 'votingStartsAt') ?? ''
  const closesRaw = formString(formData, 'votingClosesAt') ?? ''
  const startsAt = fromLagosInputValue(startsRaw)
  const closesAt = fromLagosInputValue(closesRaw)
  const errors: Record<string, string> = {}
  if (startsRaw && !startsAt) errors.votingStartsAt = 'Invalid date'
  if (closesRaw && !closesAt) errors.votingClosesAt = 'Invalid date'
  if (startsAt && closesAt && new Date(closesAt) <= new Date(startsAt)) {
    errors.votingClosesAt = 'Closing time must be after the opening time'
  }
  if (Object.keys(errors).length) return { ok: false, error: 'Please check the dates.', fieldErrors: errors }

  const supabase = await createSessionClient()
  const { error } = await supabase
    .from('competition_settings')
    .update({ voting_open: formBool(formData, 'votingOpen'), voting_starts_at: startsAt, voting_closes_at: closesAt })
    .eq('id', 1)
  if (error) return { ok: false, error: friendlyDbError(error) }
  afterMutation()
  return { ok: true, message: 'Voting schedule saved.' }
}

export async function setVotingOpen(open: boolean): Promise<ActionResult> {
  const auth = await authorizeAdmin({ superAdmin: true })
  if (!auth.ok) return auth
  const supabase = await createSessionClient()
  const { error } = await supabase.from('competition_settings').update({ voting_open: open }).eq('id', 1)
  if (error) return { ok: false, error: friendlyDbError(error) }
  afterMutation()
  return { ok: true, message: open ? 'Voting is open.' : 'Voting closed. New payments can no longer be submitted.' }
}

/**
 * Publishing final results also closes voting. While results are
 * published, payments cannot be approved (the database refuses), so the
 * published numbers cannot drift.
 */
export async function setResultsPublished(publish: boolean): Promise<ActionResult> {
  const auth = await authorizeAdmin({ superAdmin: true })
  if (!auth.ok) return auth
  const supabase = await createSessionClient()
  const update = publish
    ? { results_published: true, results_published_at: new Date().toISOString(), voting_open: false }
    : { results_published: false, results_published_at: null }
  const { error } = await supabase.from('competition_settings').update(update).eq('id', 1)
  if (error) return { ok: false, error: friendlyDbError(error) }
  afterMutation()
  return { ok: true, message: publish ? 'Final results published.' : 'Results unpublished.' }
}
