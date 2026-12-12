'use client'

import { useRouter } from 'next/navigation'
import { useActionState, useCallback } from 'react'
import { saveSettings } from '@/app/admin/actions/settings'
import { useActionToast } from '@/components/admin/client'
import { Panel } from '@/components/admin/ui'
import { Button } from '@/components/ui/button'
import { Field, Input, Textarea } from '@/components/ui/primitives'
import type { ActionResult, CompetitionSettings } from '@/lib/types'
import { submitWithoutReset } from '@/lib/submit-without-reset'

export function SettingsForm({ settings }: { settings: CompetitionSettings }) {
  const router = useRouter()
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveSettings, null)
  const e = state && !state.ok ? (state.fieldErrors ?? {}) : {}
  const refresh = useCallback(() => router.refresh(), [router])
  useActionToast(state, refresh)
  const s = settings

  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="space-y-6">
      <Panel title="Competition">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Competition name" htmlFor="competitionName" error={e.competitionName}>
            <Input id="competitionName" name="competitionName" required defaultValue={s.competition_name} />
          </Field>
          <Field label="Short name" htmlFor="shortName" error={e.shortName}>
            <Input id="shortName" name="shortName" required defaultValue={s.short_name} />
          </Field>
          <Field label="Tagline" htmlFor="tagline" optional error={e.tagline} className="sm:col-span-2">
            <Input id="tagline" name="tagline" defaultValue={s.tagline ?? ''} />
          </Field>
          <Field
            label="Announcement banner"
            htmlFor="announcement"
            optional
            error={e.announcement}
            hint="Shown in the ribbon at the top of every public page."
            className="sm:col-span-2"
          >
            <Textarea id="announcement" name="announcement" maxLength={300} defaultValue={s.announcement ?? ''} className="min-h-16" />
          </Field>
        </div>
      </Panel>

      <Panel title="Pricing">
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Price per vote (₦)" htmlFor="votePrice" error={e.votePrice} hint="Applies to new submissions only.">
            <Input id="votePrice" name="votePrice" type="number" min={1} required defaultValue={s.vote_price} />
          </Field>
          <Field label="Minimum votes per payment" htmlFor="minVotes" error={e.minVotes}>
            <Input id="minVotes" name="minVotes" type="number" min={1} required defaultValue={s.min_votes} />
          </Field>
          <Field label="Maximum votes per payment" htmlFor="maxVotes" error={e.maxVotes}>
            <Input id="maxVotes" name="maxVotes" type="number" min={1} required defaultValue={s.max_votes_per_transaction} />
          </Field>
        </div>
      </Panel>

      <Panel title="Contact & social">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="WhatsApp number" htmlFor="whatsappNumber" optional error={e.whatsappNumber} hint="International format without +, e.g. 2348012345678.">
            <Input id="whatsappNumber" name="whatsappNumber" inputMode="tel" defaultValue={s.whatsapp_number ?? ''} />
          </Field>
          <Field label="Contact phone" htmlFor="contactPhone" optional error={e.contactPhone}>
            <Input id="contactPhone" name="contactPhone" defaultValue={s.contact_phone ?? ''} />
          </Field>
          <Field label="Contact e-mail" htmlFor="contactEmail" optional error={e.contactEmail}>
            <Input id="contactEmail" name="contactEmail" type="email" defaultValue={s.contact_email ?? ''} />
          </Field>
          <Field label="Instagram URL" htmlFor="instagramUrl" optional error={e.instagramUrl}>
            <Input id="instagramUrl" name="instagramUrl" type="url" defaultValue={s.instagram_url ?? ''} />
          </Field>
          <Field label="Facebook URL" htmlFor="facebookUrl" optional error={e.facebookUrl}>
            <Input id="facebookUrl" name="facebookUrl" type="url" defaultValue={s.facebook_url ?? ''} />
          </Field>
          <Field label="X (Twitter) URL" htmlFor="xUrl" optional error={e.xUrl}>
            <Input id="xUrl" name="xUrl" type="url" defaultValue={s.x_url ?? ''} />
          </Field>
          <Field label="TikTok URL" htmlFor="tiktokUrl" optional error={e.tiktokUrl}>
            <Input id="tiktokUrl" name="tiktokUrl" type="url" defaultValue={s.tiktok_url ?? ''} />
          </Field>
          <Field label="YouTube URL" htmlFor="youtubeUrl" optional error={e.youtubeUrl}>
            <Input id="youtubeUrl" name="youtubeUrl" type="url" defaultValue={s.youtube_url ?? ''} />
          </Field>
        </div>
      </Panel>

      <div className="flex justify-end">
        <Button type="submit" variant="gold" size="lg" loading={pending}>
          Save settings
        </Button>
      </div>
    </form>
  )
}
