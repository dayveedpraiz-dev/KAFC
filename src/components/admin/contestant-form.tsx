'use client'

import { ImageUp } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useActionState, useCallback, useEffect, useMemo, useState } from 'react'
import { saveContestant } from '@/app/admin/actions/contestants'
import { useActionToast } from '@/components/admin/client'
import { Button } from '@/components/ui/button'
import { Alert, Field, Input, Select, Textarea, Toggle } from '@/components/ui/primitives'
import { slugify } from '@/lib/format'
import { PHOTO_RULES } from '@/lib/site'
import type { ActionResult, AdminContestant, Category, PaymentAccount } from '@/lib/types'
import { submitWithoutReset } from '@/lib/submit-without-reset'

export function ContestantForm({
  contestant,
  categories,
  accounts,
  isSuperAdmin,
}: {
  contestant?: AdminContestant
  categories: Category[]
  accounts: PaymentAccount[]
  isSuperAdmin: boolean
}) {
  const router = useRouter()
  const [state, action, pending] = useActionState<ActionResult<{ id: string }> | null, FormData>(saveContestant, null)
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {}
  const [name, setName] = useState(contestant?.name ?? '')
  const [slug, setSlug] = useState(contestant?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(Boolean(contestant))
  const [short, setShort] = useState(contestant?.short_description ?? '')
  const [photo, setPhoto] = useState<File | null>(null)
  const [removePhoto, setRemovePhoto] = useState(false)

  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo])
  useEffect(() => {
    if (!preview) return
    return () => URL.revokeObjectURL(preview)
  }, [preview])

  const onSuccess = useCallback(() => {
    if (!contestant) router.push('/admin/contestants')
    else router.refresh()
  }, [contestant, router])
  useActionToast(state, onSuccess)

  const defaultAccount = accounts.find((a) => a.is_default)
  const assigned = accounts.find((a) => a.id === contestant?.payment_account_id)
  const currentPhoto = removePhoto ? null : (preview ?? contestant?.photo_url ?? null)

  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="grid gap-6 grid-cols-1 xl:grid-cols-12">
      {contestant && <input type="hidden" name="id" value={contestant.id} />}
      <input type="hidden" name="removePhoto" value={removePhoto ? 'on' : ''} />

      <div className="space-y-5 rounded-2xl border border-white/[0.07] bg-ink-850/70 p-5 sm:p-6 xl:col-span-8">
        {state && !state.ok && !state.fieldErrors && <Alert tone="red">{state.error}</Alert>}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Brand / nominee name" htmlFor="name" error={errors.name}>
            <Input
              id="name"
              name="name"
              required
              maxLength={120}
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (!slugTouched) setSlug(slugify(e.target.value))
              }}
              aria-invalid={Boolean(errors.name)}
            />
          </Field>
          <Field label="URL slug" htmlFor="slug" error={errors.slug} hint={`/nominees/${slug || '…'}`}>
            <Input
              id="slug"
              name="slug"
              required
              maxLength={80}
              value={slug}
              onChange={(e) => {
                setSlugTouched(true)
                setSlug(e.target.value.toLowerCase())
              }}
              aria-invalid={Boolean(errors.slug)}
            />
          </Field>
          <Field label="Person’s name" htmlFor="realName" optional error={errors.realName}>
            <Input id="realName" name="realName" maxLength={120} defaultValue={contestant?.real_name ?? ''} />
          </Field>
          <Field label="Category" htmlFor="categoryId" error={errors.categoryId}>
            <Select id="categoryId" name="categoryId" defaultValue={contestant?.category_id ?? ''}>
              <option value="">— Uncategorised —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.is_active ? '' : ' (inactive)'}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Short description" htmlFor="shortDescription" optional error={errors.shortDescription} hint={`${short.length}/220 · shown on nominee cards`}>
          <Textarea
            id="shortDescription"
            name="shortDescription"
            maxLength={220}
            value={short}
            onChange={(e) => setShort(e.target.value)}
            className="min-h-20"
          />
        </Field>
        <Field label="Biography" htmlFor="bio" optional error={errors.bio} hint="Shown on the profile page. Leave a blank line between paragraphs.">
          <Textarea id="bio" name="bio" maxLength={5000} defaultValue={contestant?.bio ?? ''} className="min-h-40" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Website / social link" htmlFor="socialUrl" optional error={errors.socialUrl}>
            <Input id="socialUrl" name="socialUrl" type="url" placeholder="https://instagram.com/…" defaultValue={contestant?.social_url ?? ''} />
          </Field>
          <Field label="Display order" htmlFor="sortOrder" error={errors.sortOrder} hint="Lower numbers appear first.">
            <Input id="sortOrder" name="sortOrder" type="number" min={0} max={100000} defaultValue={contestant?.sort_order ?? 0} />
          </Field>
        </div>
      </div>

      <div className="space-y-6 xl:col-span-4">
        <div className="rounded-2xl border border-white/[0.07] bg-ink-850/70 p-5">
          <p className="text-sm font-semibold">Photo</p>
          <div className="mt-3 aspect-[4/5] overflow-hidden rounded-xl border border-white/10 bg-ink-950">
            {currentPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element -- preview of local file or stored photo
              <img src={currentPhoto} alt="" className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center text-sm text-smoke">No photo</div>
            )}
          </div>
          <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-full border border-gold-500/40 px-4 py-2 text-sm font-semibold text-gold-200 hover:bg-gold-500/10">
            <ImageUp className="size-4" aria-hidden />
            {contestant?.photo_url || photo ? 'Replace photo' : 'Upload photo'}
            <input
              type="file"
              name="photo"
              accept={PHOTO_RULES.accept}
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null
                setPhoto(f)
                if (f) setRemovePhoto(false)
              }}
            />
          </label>
          {(contestant?.photo_url || photo) && !removePhoto && (
            <button
              type="button"
              className="mt-2 w-full text-xs font-semibold text-ember-300 hover:underline"
              onClick={() => {
                setPhoto(null)
                setRemovePhoto(true)
              }}
            >
              Remove photo
            </button>
          )}
          <p className="mt-2 text-xs text-smoke">{PHOTO_RULES.label}</p>
          {errors.photo && <p className="mt-1 text-sm text-ember-300">{errors.photo}</p>}
        </div>

        <div className="space-y-4 rounded-2xl border border-white/[0.07] bg-ink-850/70 p-5">
          <Toggle name="isActive" label="Visible on the site" description="Hidden nominees cannot receive votes." defaultChecked={contestant?.is_active ?? true} />
          <Toggle name="isFeatured" label="Featured" description="Shown first on the home page." defaultChecked={contestant?.is_featured ?? false} />
        </div>

        <div className="rounded-2xl border border-gold-500/25 bg-gold-500/[0.04] p-5">
          <p className="text-sm font-semibold">Payment account</p>
          {isSuperAdmin ? (
            <>
              <Select name="paymentAccountId" defaultValue={contestant?.payment_account_id ?? 'default'} className="mt-3">
                <option value="default">
                  Default account{defaultAccount ? ` — ${defaultAccount.bank_name} ${defaultAccount.account_number}` : ''}
                </option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    Only {a.label} — {a.bank_name} {a.account_number}
                    {a.is_active ? '' : ' (inactive)'}
                  </option>
                ))}
              </Select>
              <p className="mt-2 text-xs leading-relaxed text-smoke">
                A specific account is used exclusively for this nominee — voters never see the default account for them.
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-mist">
              {assigned
                ? `${assigned.label} — ${assigned.bank_name} ${assigned.account_number} (exclusive)`
                : `Default account${defaultAccount ? ` — ${defaultAccount.bank_name} ${defaultAccount.account_number}` : ''}`}
              <span className="mt-1 block text-xs text-smoke">Only a super admin can change this.</span>
            </p>
          )}
        </div>

        <Button type="submit" variant="gold" size="lg" className="w-full" loading={pending}>
          {contestant ? 'Save changes' : 'Add nominee'}
        </Button>
      </div>
    </form>
  )
}
