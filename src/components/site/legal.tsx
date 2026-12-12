import type { ReactNode } from 'react'
import { PageHeader } from '@/components/site/page-header'
import { Container } from '@/components/ui/primitives'

export function LegalPage({
  eyebrow,
  title,
  accent,
  updated,
  children,
}: {
  eyebrow: string
  title: string
  accent: string
  updated: string
  children: ReactNode
}) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} accent={accent} description={`Last updated ${updated}`} />
      <section className="py-16">
        <Container className="max-w-3xl">
          <div className="space-y-10 text-[0.98rem] leading-relaxed text-ivory/80 [&_a]:text-gold-300 [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_strong]:text-ivory [&_ul]:mt-3 [&_ul]:space-y-2">
            {children}
          </div>
        </Container>
      </section>
    </>
  )
}

export function LegalSection({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="flex items-baseline gap-3 font-display text-2xl uppercase text-ivory">
        <span className="text-gold-500">{String(n).padStart(2, '0')}</span>
        {title}
      </h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  )
}
