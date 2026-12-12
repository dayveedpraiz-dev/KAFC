import { Logo } from '@/components/brand/logo'
import { NotFoundView } from '@/components/site/not-found-view'

export default function NotFound() {
  return (
    <main className="min-h-dvh">
      <div className="mx-auto flex max-w-7xl px-5 py-6 sm:px-8">
        <Logo />
      </div>
      <NotFoundView />
    </main>
  )
}
