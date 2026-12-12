import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage, LegalSection } from '@/components/site/legal'

export const metadata: Metadata = {
  title: 'Voting Terms',
  description: 'Terms and conditions for voting in KCFA – Kogi Creative Frame Award 2026.',
}

export default function TermsPage() {
  return (
    <LegalPage eyebrow="KCFA 2026" title="Voting" accent="terms" updated="12 December 2026">
      <p>
        These terms apply to everyone who votes in KCFA – Kogi Creative Frame Award 2026 (“KCFA”), organised by Artistry,
        Pixels &amp; Frames (“APF Community”, “we”). By submitting a vote you agree to them.
      </p>

      <LegalSection n={1} title="How votes are counted">
        <ul>
          <li>Each vote costs the price shown on the voting page (₦100 per vote unless announced otherwise).</li>
          <li>Votes are paid for by direct bank transfer to the account displayed on the selected nominee’s voting page.</li>
          <li>
            A vote counts <strong>only after an administrator has verified the transfer</strong>. Uploading a receipt does not
            by itself add votes. Pending and rejected submissions are never counted.
          </li>
          <li>Leaderboard figures show approved votes only and may change as payments are verified.</li>
        </ul>
      </LegalSection>

      <LegalSection n={2} title="Payments">
        <ul>
          <li>Transfer the exact amount shown, to the exact account shown for your chosen nominee.</li>
          <li>Payments to any other account — including accounts shared privately or on social media — cannot be verified.</li>
          <li>Each bank transaction can be submitted once. A receipt submitted for one vote cannot be reused.</li>
          <li>
            Payments are voluntary support for nominees and are <strong>non-refundable</strong>, except where the organisers
            decide otherwise (for example a transfer made while voting was closed).
          </li>
        </ul>
      </LegalSection>

      <LegalSection n={3} title="Verification and rejection">
        <p>Administrators may reject a submission, with a reason, if for example:</p>
        <ul>
          <li>the amount does not match the number of votes selected;</li>
          <li>the transfer cannot be found in the receiving account, or was sent to a different account;</li>
          <li>the receipt is unreadable, incomplete, edited or already used;</li>
          <li>the transaction reference has already been submitted.</li>
        </ul>
        <p>
          You can check the status of your submission on the <Link href="/track">Track my vote</Link> page.
        </p>
      </LegalSection>

      <LegalSection n={4} title="Fair play">
        <p>
          Fraudulent receipts, automated submissions, attempts to interfere with the platform or impersonation of the organisers
          will lead to rejection of the affected votes and may lead to disqualification of a nominee who knowingly benefits.
        </p>
      </LegalSection>

      <LegalSection n={5} title="Voting period and results">
        <p>
          The organisers set the voting period and may extend, pause or close voting where necessary. Final results are
          published on this website once all outstanding payments have been reviewed. The organisers’ decision on verified votes
          is final.
        </p>
      </LegalSection>

      <LegalSection n={6} title="Contact">
        <p>
          Questions about a payment? Contact the organisers using the WhatsApp or e-mail details in the site footer, quoting your
          KCFA payment reference.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
