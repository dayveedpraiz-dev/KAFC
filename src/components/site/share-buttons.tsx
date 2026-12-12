'use client'

import { Link2, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { ChatIcon } from '@/components/site/icons'

/** Share a nominee page: native share sheet, WhatsApp, or copy link. */
export function ShareButtons({ path, text }: { path: string; text: string }) {
  const url = () => `${window.location.origin}${path}`
  const btn =
    'inline-flex h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 text-xs font-semibold text-ivory/85 transition-colors hover:border-gold-500/40 hover:text-gold-100'

  async function nativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({ title: text, text, url: url() })
      } catch {
        /* dismissed */
      }
    } else {
      await copy()
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url())
      toast.success('Link copied — share it with your friends!')
    } catch {
      toast.error('Could not copy the link.')
    }
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={nativeShare} className={btn}>
        <Share2 className="size-4" aria-hidden /> Share
      </button>
      <a
        className={btn}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => {
          e.currentTarget.href = `https://wa.me/?text=${encodeURIComponent(`${text} ${url()}`)}`
        }}
        href="https://wa.me/"
      >
        <ChatIcon className="size-4" aria-hidden /> WhatsApp
      </a>
      <button type="button" onClick={copy} className={btn}>
        <Link2 className="size-4" aria-hidden /> Copy link
      </button>
    </div>
  )
}
