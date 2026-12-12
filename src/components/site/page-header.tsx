import type { ReactNode } from 'react'
import { Container, Eyebrow } from '@/components/ui/primitives'
import { cn } from '@/lib/cn'

/** Title band used at the top of every interior page. */
export function PageHeader({
  eyebrow,
  title,
  accent,
  description,
  children,
  className,
}: {
  eyebrow: string
  title: string
  accent?: string
  description?: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <header className={cn('grain relative overflow-clip border-b border-white/[0.06]', className)}>
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -right-32 -top-48 size-[34rem] rounded-full bg-gold-500/[0.12] blur-[110px]" />
        <div className="absolute -left-24 bottom-0 size-72 rounded-full bg-ember-600/[0.07] blur-[100px]" />
      </div>
      <Container className="relative py-14 sm:py-20">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-5 max-w-4xl font-display text-5xl uppercase leading-[0.92] tracking-tight sm:text-7xl">
          {title} {accent && <span className="text-gold-metal">{accent}</span>}
        </h1>
        {description && <div className="mt-5 max-w-2xl text-base leading-relaxed text-mist sm:text-lg">{description}</div>}
        {children && <div className="mt-8">{children}</div>}
      </Container>
      <div className="hatch h-2 opacity-70" aria-hidden />
    </header>
  )
}
