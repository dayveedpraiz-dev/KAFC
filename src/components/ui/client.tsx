'use client'

import { Check, Copy } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/cn'
import { formatNumber } from '@/lib/format'

// ------------------------------------------------------------- CopyButton
export function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  className,
  toastMessage,
}: {
  value: string
  label?: string
  copiedLabel?: string
  className?: string
  toastMessage?: string
}) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = value
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setCopied(true)
    if (toastMessage) toast.success(toastMessage)
    window.setTimeout(() => setCopied(false), 1800)
  }
  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors',
        copied
          ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
          : 'border-gold-500/40 bg-gold-500/10 text-gold-200 hover:bg-gold-500/20',
        className,
      )}
      aria-label={`${label}: ${value}`}
    >
      {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      {copied ? copiedLabel : label}
    </button>
  )
}

// -------------------------------------------------------------- useNow
function subscribeSecond(cb: () => void) {
  const id = window.setInterval(cb, 1000)
  return () => window.clearInterval(id)
}
/** Current time that ticks every second on the client; null during SSR. */
export function useNow(): number | null {
  return useSyncExternalStore(
    subscribeSecond,
    () => Math.floor(Date.now() / 1000) * 1000,
    () => null,
  )
}

// ------------------------------------------------------------ Countdown
export function Countdown({ target, compact = false }: { target: string; compact?: boolean }) {
  const now = useNow()
  const end = new Date(target).getTime()
  const diff = now === null ? null : Math.max(0, end - now)
  const parts =
    diff === null
      ? null
      : {
          days: Math.floor(diff / 86_400_000),
          hours: Math.floor((diff % 86_400_000) / 3_600_000),
          minutes: Math.floor((diff % 3_600_000) / 60_000),
          seconds: Math.floor((diff % 60_000) / 1000),
        }
  const units: [keyof NonNullable<typeof parts>, string][] = [
    ['days', 'Days'],
    ['hours', 'Hours'],
    ['minutes', 'Minutes'],
    ['seconds', 'Seconds'],
  ]
  return (
    <div className={cn('grid grid-cols-4', compact ? 'gap-2' : 'gap-3 sm:gap-5')} role="timer" aria-live="off">
      {units.map(([key, label]) => (
        <div
          key={key}
          className={cn(
            'relative overflow-hidden rounded-2xl border border-gold-500/25 bg-gradient-to-b from-ink-750 to-ink-900 text-center',
            compact ? 'px-2 py-3' : 'px-2 py-5 sm:py-7',
          )}
        >
          <div className="absolute inset-x-0 top-1/2 h-px bg-black/60" aria-hidden />
          <div
            className={cn(
              'font-display tabular-nums leading-none text-gold-metal',
              compact ? 'text-3xl' : 'text-5xl sm:text-7xl',
            )}
          >
            {parts ? String(parts[key]).padStart(2, '0') : '--'}
          </div>
          <div className={cn('mt-2 font-semibold uppercase tracking-[0.25em] text-mist', compact ? 'text-[0.55rem]' : 'text-[0.65rem] sm:text-xs')}>
            {label}
          </div>
        </div>
      ))}
    </div>
  )
}

// ------------------------------------------------------- AnimatedNumber
export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const [display, setDisplay] = useState(value)
  const fromRef = useRef(value)
  useEffect(() => {
    const from = fromRef.current
    if (from === value) return
    const start = performance.now()
    const duration = 900
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration)
      const eased = 1 - Math.pow(1 - p, 4)
      setDisplay(Math.round(from + (value - from) * eased))
      if (p < 1) raf = requestAnimationFrame(tick)
      else fromRef.current = value
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <span className={cn('tabular-nums', className)}>{formatNumber(display)}</span>
}

// ---------------------------------------------------------- RevealRoot
/** Adds fade-up reveal to elements marked with data-reveal. */
export function RevealRoot() {
  const pathname = usePathname()
  useEffect(() => {
    const root = document.documentElement
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    root.classList.add('reveal-ready')
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )
    const observe = () =>
      document.querySelectorAll('[data-reveal]:not(.is-visible)').forEach((el) => io.observe(el))
    observe()
    // Streamed sections arrive later; watch for them.
    const mo = new MutationObserver(observe)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [pathname])
  return null
}
