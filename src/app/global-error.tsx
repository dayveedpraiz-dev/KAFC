'use client'

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ background: '#09090b', color: '#f7f4ed', fontFamily: 'system-ui, sans-serif' }}>
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', textAlign: 'center', padding: 24 }}>
          <div>
            <h1 style={{ fontSize: 32, margin: 0 }}>Something went wrong</h1>
            <p style={{ color: '#aaa59b' }}>Please refresh the page or try again shortly.</p>
            <button
              onClick={reset}
              style={{ marginTop: 16, padding: '12px 24px', borderRadius: 999, border: 0, background: '#e0a52a', fontWeight: 700 }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  )
}
