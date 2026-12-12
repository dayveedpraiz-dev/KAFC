/** Shared shapes for the public voting server actions. */

export type SubmittedVote = {
  referenceCode: string
  contestantName: string
  votes: number
  amount: number
  submittedAt: string
}

export type SubmitVoteState =
  | { status: 'idle' }
  | { status: 'error'; error: string; code?: string | null; fieldErrors?: Record<string, string> }
  | { status: 'success'; vote: SubmittedVote }

export type VoteStatusResult = {
  referenceCode: string
  status: 'pending' | 'approved' | 'rejected'
  contestantName: string
  votes: number
  amount: number
  submittedAt: string
  reviewedAt: string | null
  rejectionReason: string | null
}

export type TrackState =
  | { status: 'idle' }
  | { status: 'error'; error: string; fieldErrors?: Record<string, string> }
  | { status: 'not_found' }
  | { status: 'found'; result: VoteStatusResult }
