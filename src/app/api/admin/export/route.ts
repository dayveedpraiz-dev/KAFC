import { type NextRequest } from 'next/server'
import { getCurrentAdmin } from '@/lib/auth'
import { isSupabaseConfigured } from '@/lib/env'
import { rankContestants } from '@/lib/format'
import { createSessionClient } from '@/lib/supabase/server'
import type { Contestant } from '@/lib/types'

/**
 * CSV exports for administrators. Data is read with the admin's own
 * session, so RLS applies. Cells are escaped and neutralised against
 * spreadsheet formula injection.
 */

function cell(value: unknown): string {
  let s = value === null || value === undefined ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function toCsv(header: string[], rows: unknown[][]): string {
  return '﻿' + [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}

function csvResponse(name: string, body: string) {
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
  return new Response(body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="kcfa-${name}-${stamp}.csv"`,
      'Cache-Control': 'no-store',
    },
  })
}

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return new Response('Not configured', { status: 503 })
  const admin = await getCurrentAdmin()
  if (!admin) return new Response('Unauthorized', { status: 401 })

  const supabase = await createSessionClient()
  const type = request.nextUrl.searchParams.get('type')

  if (type === 'leaderboard') {
    const { data, error } = await supabase
      .from('contestants')
      .select('id, name, slug, real_name, is_active, total_votes, category:categories(name)')
      .order('name')
    if (error) return new Response('Export failed', { status: 500 })
    const rows = (data ?? []).map((r) => {
      const category = Array.isArray(r.category) ? r.category[0] : r.category
      return { ...(r as unknown as Contestant), total_votes: Number(r.total_votes), categoryName: (category as { name?: string } | null)?.name ?? '' }
    })
    const ranked = rankContestants(rows.filter((r) => r.is_active))
    return csvResponse(
      'leaderboard',
      toCsv(
        ['Rank', 'Nominee', 'Person', 'Category', 'Approved votes'],
        ranked.map((r) => [r.total_votes > 0 ? r.rank : '', r.name, r.real_name ?? '', r.categoryName, r.total_votes]),
      ),
    )
  }

  if (type === 'transactions') {
    const status = request.nextUrl.searchParams.get('status')
    const rows: unknown[][] = []
    const pageSize = 1000
    for (let from = 0; from < 200_000; from += pageSize) {
      let query = supabase
        .from('vote_transactions')
        .select(
          'reference_code, bank_reference, status, voter_name, voter_email, voter_phone, sender_account_name, vote_quantity, unit_price, amount, payment_bank_name, payment_account_number, payment_account_name, submitted_at, reviewed_at, review_note, contestant:contestants(name)',
        )
        .order('submitted_at', { ascending: true })
        .range(from, from + pageSize - 1)
      if (status === 'pending' || status === 'approved' || status === 'rejected') query = query.eq('status', status)
      const { data, error } = await query
      if (error) return new Response('Export failed', { status: 500 })
      for (const t of data ?? []) {
        const c = Array.isArray(t.contestant) ? t.contestant[0] : t.contestant
        rows.push([
          t.reference_code,
          t.bank_reference,
          t.status,
          (c as { name?: string } | null)?.name ?? '',
          t.vote_quantity,
          t.unit_price,
          t.amount,
          t.voter_name,
          t.voter_email,
          t.voter_phone ?? '',
          t.sender_account_name ?? '',
          `${t.payment_bank_name} ${t.payment_account_number} (${t.payment_account_name})`,
          t.submitted_at,
          t.reviewed_at ?? '',
          t.review_note ?? '',
        ])
      }
      if (!data || data.length < pageSize) break
    }
    return csvResponse(
      `payments-${status && status !== 'all' ? status : 'all'}`,
      toCsv(
        [
          'Reference',
          'Bank reference',
          'Status',
          'Nominee',
          'Votes',
          'Unit price',
          'Amount',
          'Voter name',
          'Voter e-mail',
          'Voter phone',
          'Paying account name',
          'Paid into',
          'Submitted at',
          'Reviewed at',
          'Review note',
        ],
        rows,
      ),
    )
  }

  return new Response('Unknown export type', { status: 400 })
}
