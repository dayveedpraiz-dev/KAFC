'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import type { ActionResult } from '@/lib/types'

type Variant = 'vote' | 'gold' | 'outline' | 'ghost' | 'subtle' | 'danger'

/** Toast the outcome of a useActionState form once per result. */
type ToastableResult = { ok: true; message?: string } | { ok: false; error: string }

export function useActionToast(state: ToastableResult | null, onSuccess?: () => void) {
  const last = useRef(state)
  useEffect(() => {
    if (!state || state === last.current) return
    last.current = state
    if (state.ok) {
      toast.success(state.message ?? 'Saved.')
      onSuccess?.()
    } else {
      toast.error(state.error)
    }
  }, [state, onSuccess])
}

/**
 * Runs a (bound) server action, optionally behind a confirmation dialog,
 * then toasts the result and refreshes the page data.
 */
export function ActionButton({
  action,
  children,
  variant = 'subtle',
  size = 'sm',
  confirm,
  confirmLabel = 'Confirm',
  className,
  disabled,
  onDone,
}: {
  action: () => Promise<ActionResult>
  children: ReactNode
  variant?: Variant
  size?: 'sm' | 'md' | 'lg'
  confirm?: { title: string; body?: ReactNode; tone?: 'danger' | 'default' }
  confirmLabel?: string
  className?: string
  disabled?: boolean
  onDone?: (result: ActionResult) => void
}) {
  const [pending, start] = useTransition()
  const [open, setOpen] = useState(false)
  const router = useRouter()

  function run() {
    start(async () => {
      const result = await action()
      setOpen(false)
      if (result.ok) toast.success(result.message ?? 'Done.')
      else toast.error(result.error)
      onDone?.(result)
      router.refresh()
    })
  }

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        loading={pending && !confirm}
        disabled={disabled || pending}
        onClick={() => (confirm ? setOpen(true) : run())}
      >
        {children}
      </Button>
      {confirm && (
        <ConfirmDialog
          open={open}
          title={confirm.title}
          body={confirm.body}
          tone={confirm.tone}
          confirmLabel={confirmLabel}
          pending={pending}
          onCancel={() => setOpen(false)}
          onConfirm={run}
        />
      )}
    </>
  )
}

export function ConfirmDialog({
  open,
  title,
  body,
  tone = 'default',
  confirmLabel,
  pending,
  onCancel,
  onConfirm,
  children,
}: {
  open: boolean
  title: string
  body?: ReactNode
  tone?: 'danger' | 'default'
  confirmLabel: string
  pending?: boolean
  onCancel: () => void
  onConfirm: () => void
  children?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        if (!pending) onCancel()
      }}
      className="m-auto w-[min(92vw,30rem)] rounded-2xl border border-white/10 bg-ink-850 p-0 text-ivory shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <h2 className="font-display text-2xl uppercase">{title}</h2>
        {body && <div className="mt-3 text-sm leading-relaxed text-mist">{body}</div>}
        {children}
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
          <Button type="button" variant={tone === 'danger' ? 'danger' : 'gold'} size="sm" loading={pending} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
