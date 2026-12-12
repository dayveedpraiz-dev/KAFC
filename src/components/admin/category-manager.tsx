'use client'

import { Pencil } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useActionState, useCallback, useState } from 'react'
import { deleteCategory, saveCategory } from '@/app/admin/actions/categories'
import { ActionButton, useActionToast } from '@/components/admin/client'
import { Button } from '@/components/ui/button'
import { Badge, Field, Input, Textarea, Toggle } from '@/components/ui/primitives'
import { slugify } from '@/lib/format'
import type { ActionResult, Category } from '@/lib/types'
import { submitWithoutReset } from '@/lib/submit-without-reset'

type Row = Category & { contestant_count: number }

function CategoryForm({ category, onDone }: { category?: Row; onDone?: () => void }) {
  const router = useRouter()
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveCategory, null)
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {}
  const [name, setName] = useState(category?.name ?? '')
  const [slug, setSlug] = useState(category?.slug ?? '')
  const [touched, setTouched] = useState(Boolean(category))
  const [formKey, setFormKey] = useState(0)
  const success = useCallback(() => {
    router.refresh()
    if (category) onDone?.()
    else {
      setName('')
      setSlug('')
      setTouched(false)
      setFormKey((k) => k + 1)
    }
  }, [category, onDone, router])
  useActionToast(state, success)

  return (
    <form key={formKey} action={action} onSubmit={submitWithoutReset(action)} className="space-y-4">
      {category && <input type="hidden" name="id" value={category.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor={`name-${category?.id ?? 'new'}`} error={errors.name}>
          <Input
            id={`name-${category?.id ?? 'new'}`}
            name="name"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (!touched) setSlug(slugify(e.target.value))
            }}
          />
        </Field>
        <Field label="Slug" htmlFor={`slug-${category?.id ?? 'new'}`} error={errors.slug}>
          <Input
            id={`slug-${category?.id ?? 'new'}`}
            name="slug"
            required
            value={slug}
            onChange={(e) => {
              setTouched(true)
              setSlug(e.target.value.toLowerCase())
            }}
          />
        </Field>
      </div>
      <Field label="Description" htmlFor={`desc-${category?.id ?? 'new'}`} optional error={errors.description}>
        <Textarea id={`desc-${category?.id ?? 'new'}`} name="description" maxLength={500} defaultValue={category?.description ?? ''} className="min-h-20" />
      </Field>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6">
          <Field label="Order" htmlFor={`order-${category?.id ?? 'new'}`}>
            <Input id={`order-${category?.id ?? 'new'}`} name="sortOrder" type="number" min={0} defaultValue={category?.sort_order ?? 0} className="w-28" />
          </Field>
          <Toggle name="isActive" label="Active" defaultChecked={category?.is_active ?? true} />
        </div>
        <div className="flex gap-2">
          {category && (
            <Button type="button" variant="ghost" size="sm" onClick={onDone}>
              Cancel
            </Button>
          )}
          <Button type="submit" variant="gold" size="sm" loading={pending}>
            {category ? 'Save' : 'Add category'}
          </Button>
        </div>
      </div>
    </form>
  )
}

export function CategoryManager({ categories }: { categories: Row[] }) {
  const [editing, setEditing] = useState<string | null>(null)
  return (
    <div className="grid gap-6 grid-cols-1 xl:grid-cols-12">
      <div className="space-y-3 xl:col-span-7">
        {categories.length === 0 && <p className="text-sm text-mist">No categories yet.</p>}
        {categories.map((c) => (
          <div key={c.id} className="rounded-2xl border border-white/[0.07] bg-ink-850/70 p-5">
            {editing === c.id ? (
              <CategoryForm category={c} onDone={() => setEditing(null)} />
            ) : (
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-semibold">
                    {c.name} {!c.is_active && <Badge className="ml-2">Inactive</Badge>}
                  </p>
                  <p className="text-xs text-smoke">
                    /{c.slug} · {c.contestant_count} nominee{c.contestant_count === 1 ? '' : 's'} · order {c.sort_order}
                  </p>
                  {c.description && <p className="mt-2 text-sm text-mist">{c.description}</p>}
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="subtle" size="sm" onClick={() => setEditing(c.id)}>
                    <Pencil className="size-3.5" aria-hidden /> Edit
                  </Button>
                  <ActionButton
                    action={deleteCategory.bind(null, c.id)}
                    variant="danger"
                    confirm={{
                      title: `Delete “${c.name}”?`,
                      tone: 'danger',
                      body:
                        c.contestant_count > 0
                          ? `${c.contestant_count} nominee(s) will become uncategorised. Their votes are not affected.`
                          : 'This category has no nominees.',
                    }}
                    confirmLabel="Delete"
                  >
                    Delete
                  </ActionButton>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="xl:col-span-5">
        <div className="rounded-2xl border border-gold-500/25 bg-gold-500/[0.04] p-5">
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.18em]">New category</p>
          <CategoryForm />
        </div>
      </div>
    </div>
  )
}
