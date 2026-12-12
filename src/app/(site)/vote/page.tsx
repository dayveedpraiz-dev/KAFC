import { redirect } from 'next/navigation'

/** Voting always starts from a nominee, so /vote sends people to the list. */
export default function VoteIndexPage() {
  redirect('/nominees')
}
