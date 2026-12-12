import { ButtonLink } from '@/components/ui/button'
import { Container } from '@/components/ui/primitives'

export function NotFoundView() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <p className="font-display text-[clamp(6rem,22vw,12rem)] leading-none text-gold-metal">404</p>
      <h1 className="mt-2 font-display text-4xl uppercase">Out of frame</h1>
      <p className="mt-3 max-w-md text-mist">
        The page or nominee you are looking for doesn’t exist or is no longer available.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <ButtonLink href="/nominees" variant="vote">
          See the nominees
        </ButtonLink>
        <ButtonLink href="/" variant="subtle">
          Back home
        </ButtonLink>
      </div>
    </Container>
  )
}
