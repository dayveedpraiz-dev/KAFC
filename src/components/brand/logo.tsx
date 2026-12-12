import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/cn'

/** APF wordmark (white + gold, transparent) with optional KCFA lockup. */
export function Logo({ className, withText = true, href = '/' }: { className?: string; withText?: boolean; href?: string }) {
  return (
    <Link href={href} className={cn('group flex items-center gap-3', className)} aria-label="APF – KCFA 2026 home">
      <Image src="/brand/apf-mark.png" alt="APF" width={590} height={169} loading="eager" className="h-7 w-auto sm:h-8" />
      {withText && (
        <span className="hidden whitespace-nowrap border-l border-white/15 pl-3 leading-tight sm:block">
          <span className="block font-display text-[0.95rem] uppercase tracking-[0.08em] text-gold-metal">KCFA 2026</span>
          <span className="block text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-mist">APF Community</span>
        </span>
      )}
    </Link>
  )
}

export function FullLogo({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/apf-logo-full.png"
      alt="Artistry, Pixels & Frames — APF Community"
      width={824}
      height={283}
      className={cn('h-auto w-56', className)}
    />
  )
}
