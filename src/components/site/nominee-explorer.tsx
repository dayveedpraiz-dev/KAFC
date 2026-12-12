'use client'

import { Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { NomineeCard } from '@/components/site/nominee-card'
import { useLiveContestants } from '@/components/site/use-live-contestants'
import { AnimatedNumber } from '@/components/ui/client'
import { LiveDot } from '@/components/ui/primitives'
import { cn } from '@/lib/cn'
import { rankContestants } from '@/lib/format'
import type { Category, Contestant } from '@/lib/types'

type Sort = 'featured' | 'votes' | 'az'

export function NomineeExplorer({
  initial,
  categories,
  votingOpen,
}: {
  initial: Contestant[]
  categories: Category[]
  votingOpen: boolean
}) {
  const { contestants, status } = useLiveContestants(initial)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string>('all')
  const [sort, setSort] = useState<Sort>('featured')

  const ranks = useMemo(() => {
    const m = new Map<string, number>()
    rankContestants(contestants).forEach((c) => m.set(c.id, c.rank))
    return m
  }, [contestants])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = contestants.filter((c) => {
      if (category !== 'all' && c.category?.id !== category) return false
      if (!q) return true
      return [c.name, c.real_name, c.category?.name, c.short_description].some((v) => v?.toLowerCase().includes(q))
    })
    if (sort === 'votes') list.sort((a, b) => b.total_votes - a.total_votes || a.name.localeCompare(b.name))
    else if (sort === 'az') list.sort((a, b) => a.name.localeCompare(b.name))
    else list.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || a.sort_order - b.sort_order || a.name.localeCompare(b.name))
    return list
  }, [contestants, query, category, sort])

  const usedCategories = categories.filter((cat) => contestants.some((c) => c.category?.id === cat.id))

  return (
    <div>
      <div className="sticky top-16 z-30 -mx-5 border-y border-white/[0.06] bg-ink-900/90 px-5 py-4 backdrop-blur-xl sm:top-[4.5rem] sm:mx-0 sm:rounded-2xl sm:border">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Search nominees</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-gold-500" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by brand, name or category…"
              className="h-12 w-full rounded-full border border-white/10 bg-ink-950/70 pl-11 pr-10 text-sm text-ivory placeholder:text-smoke focus:border-gold-500/60 focus:outline-none focus:ring-2 focus:ring-gold-500/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-smoke hover:text-ivory"
                aria-label="Clear search"
              >
                <X className="size-4" />
              </button>
            )}
          </label>
          <div className="flex items-center gap-3">
            <div className="scrollbar-none -mx-1 flex flex-1 gap-2 overflow-x-auto px-1 lg:flex-none">
              {[{ id: 'all', name: 'All categories' }, ...usedCategories].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  aria-pressed={category === cat.id}
                  className={cn(
                    'h-10 shrink-0 rounded-full border px-4 text-xs font-semibold transition-colors',
                    category === cat.id
                      ? 'border-gold-400 bg-gold-500 text-ink-950'
                      : 'border-white/10 text-ivory/70 hover:border-gold-500/40 hover:text-ivory',
                  )}
                >
                  {cat.name}
                </button>
              ))}
            </div>
            <label className="shrink-0">
              <span className="sr-only">Sort nominees</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="h-10 rounded-full border border-white/10 bg-ink-950/70 px-4 text-xs font-semibold text-ivory focus:border-gold-500/60 focus:outline-none"
              >
                <option value="featured">Featured</option>
                <option value="votes">Most votes</option>
                <option value="az">A – Z</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between text-sm text-mist">
        <p>
          Showing <span className="font-semibold text-ivory">{visible.length}</span> of {contestants.length} nominees
        </p>
        <LiveDot label={status === 'live' ? 'Live votes' : 'Auto-updating'} />
      </div>

      {visible.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center">
          <p className="font-display text-2xl uppercase text-ivory">No nominees match</p>
          <p className="mt-2 text-sm text-mist">Try a different name or clear the filters.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setCategory('all')
            }}
            className="mt-6 text-sm font-semibold text-gold-300 underline underline-offset-4"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((c, i) => (
            <NomineeCard
              key={c.id}
              contestant={c}
              rank={ranks.get(c.id)}
              votingOpen={votingOpen}
              index={i}
              priority={i < 4}
              votesNode={<AnimatedNumber value={c.total_votes} />}
            />
          ))}
        </div>
      )}
    </div>
  )
}
