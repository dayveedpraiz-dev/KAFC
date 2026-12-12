import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Container({ className, ...rest }: ComponentProps<'div'>) {
  return <div className={cn('mx-auto w-full max-w-7xl px-5 sm:px-8', className)} {...rest} />
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('flex items-center gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.35em] text-gold-400', className)}>
      <span className="h-px w-8 bg-gold-500/70" aria-hidden />
      {children}
    </p>
  )
}

export function SectionHeading({
  eyebrow,
  title,
  accent,
  description,
  align = 'left',
  className,
}: {
  eyebrow?: string
  title: string
  accent?: string
  description?: ReactNode
  align?: 'left' | 'center'
  className?: string
}) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center', className)}>
      {eyebrow && <Eyebrow className={cn(align === 'center' && 'justify-center')}>{eyebrow}</Eyebrow>}
      <h2 className="mt-4 font-display text-4xl uppercase leading-[0.95] tracking-tight text-ivory sm:text-5xl lg:text-6xl">
        {title} {accent && <span className="text-gold-metal">{accent}</span>}
      </h2>
      {description && <div className="mt-5 text-base leading-relaxed text-mist sm:text-lg">{description}</div>}
    </div>
  )
}

export function Card({ className, ...rest }: ComponentProps<'div'>) {
  return <div className={cn('rounded-2xl border border-white/[0.07] bg-ink-850/80 edge-gold', className)} {...rest} />
}

type BadgeTone = 'gold' | 'red' | 'green' | 'neutral' | 'amber' | 'blue'
const badgeTones: Record<BadgeTone, string> = {
  gold: 'border-gold-500/40 bg-gold-500/10 text-gold-200',
  red: 'border-ember-500/40 bg-ember-500/10 text-ember-300',
  green: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  amber: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
  blue: 'border-sky-500/40 bg-sky-500/10 text-sky-200',
  neutral: 'border-white/15 bg-white/5 text-ivory/80',
}

export function Badge({ tone = 'neutral', className, ...rest }: ComponentProps<'span'> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wider',
        badgeTones[tone],
        className,
      )}
      {...rest}
    />
  )
}

/** Red block label, like the "NOMINEE" / "VOTE" tags on the poster. */
export function PosterTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-block bg-ember-500 px-2.5 py-1 font-display text-[0.8rem] uppercase leading-none tracking-[0.12em] text-white',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-white/[0.06]', className)} aria-hidden />
}

export function LiveDot({ className, label = 'Live' }: { className?: string; label?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-[0.7rem] font-bold uppercase tracking-[0.25em] text-ember-300', className)}>
      <span className="size-2 rounded-full bg-ember-500 animate-pulse-dot" aria-hidden />
      {label}
    </span>
  )
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn('rule-gold opacity-60', className)} aria-hidden />
}

// ---------------------------------------------------------------- forms

export function Label({ className, ...rest }: ComponentProps<'label'>) {
  return <label className={cn('mb-1.5 block text-sm font-semibold text-ivory/90', className)} {...rest} />
}

const fieldBase =
  'w-full rounded-xl border border-white/10 bg-ink-950/70 px-4 py-3 text-[0.95rem] text-ivory placeholder:text-smoke transition-colors focus:border-gold-500/70 focus:outline-none focus:ring-2 focus:ring-gold-500/20 disabled:opacity-60 aria-[invalid=true]:border-ember-500/70'

export function Input({ className, ...rest }: ComponentProps<'input'>) {
  return <input className={cn(fieldBase, 'h-12', className)} {...rest} />
}

export function Textarea({ className, ...rest }: ComponentProps<'textarea'>) {
  return <textarea className={cn(fieldBase, 'min-h-28 resize-y', className)} {...rest} />
}

export function Select({ className, children, ...rest }: ComponentProps<'select'>) {
  return (
    <select className={cn(fieldBase, 'h-12 appearance-none bg-[length:16px] bg-[right_1rem_center] bg-no-repeat pr-10', className)} style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23e0a52a' stroke-width='2'><path d='m6 9 6 6 6-6'/></svg>\")" }} {...rest}>
      {children}
    </select>
  )
}

export function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm text-ember-300">
      {message}
    </p>
  )
}

export function FieldHint({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 text-xs text-smoke">{children}</p>
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
  optional,
}: {
  label: string
  htmlFor: string
  error?: string
  hint?: ReactNode
  children: ReactNode
  className?: string
  optional?: boolean
}) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor}>
        {label} {optional && <span className="font-normal text-smoke">(optional)</span>}
      </Label>
      {children}
      {error ? <FieldError message={error} id={`${htmlFor}-error`} /> : hint ? <FieldHint>{hint}</FieldHint> : null}
    </div>
  )
}

export function Toggle({
  name,
  label,
  description,
  defaultChecked,
  disabled,
}: {
  name: string
  label: string
  description?: string
  defaultChecked?: boolean
  disabled?: boolean
}) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3', disabled && 'cursor-not-allowed opacity-60')}>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" name={name} defaultChecked={defaultChecked} disabled={disabled} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full border border-white/15 bg-ink-700 transition-colors peer-checked:border-gold-500 peer-checked:bg-gold-500/80 peer-focus-visible:ring-2 peer-focus-visible:ring-gold-400" />
        <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-ivory shadow transition-transform peer-checked:translate-x-5" />
      </span>
      <span>
        <span className="block text-sm font-semibold text-ivory">{label}</span>
        {description && <span className="block text-xs text-smoke">{description}</span>}
      </span>
    </label>
  )
}

export function Alert({
  tone = 'gold',
  title,
  children,
  className,
}: {
  tone?: 'gold' | 'red' | 'green' | 'neutral'
  title?: string
  children?: ReactNode
  className?: string
}) {
  const tones = {
    gold: 'border-gold-500/30 bg-gold-500/[0.07] text-gold-100',
    red: 'border-ember-500/40 bg-ember-500/[0.08] text-ember-300',
    green: 'border-emerald-500/30 bg-emerald-500/[0.07] text-emerald-200',
    neutral: 'border-white/10 bg-white/[0.03] text-ivory/80',
  }
  return (
    <div role={tone === 'red' ? 'alert' : 'status'} className={cn('rounded-xl border px-4 py-3 text-sm leading-relaxed', tones[tone], className)}>
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className={cn(title && 'mt-1 opacity-90')}>{children}</div>}
    </div>
  )
}
