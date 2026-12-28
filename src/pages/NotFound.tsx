import { ArrowLeft } from 'lucide-react'

import { ButtonLink } from '../components/Button'
import { GlyphRipple, SwishyBand } from '../components/Kinetic'
import { Logo } from '../components/Logo'
import { Link } from '../lib/router'

export function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-navy px-4 py-16 text-surface">
      <GlyphRipple className="pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_at_center,black,transparent_78%)]" />
      <div className="relative grid flex-1 place-items-center">
        <div className="w-full max-w-lg text-center">
          <Link href="/" className="inline-block rounded-sm" aria-label="Kaghaz home">
            <Logo dark />
          </Link>
          <p className="label-caps mt-12 text-accent">404</p>
          <h1 className="mt-4 text-[44px] leading-[0.95] font-normal tracking-[-0.035em] text-surface text-balance sm:text-[64px]">This page never arrived.</h1>
          <p className="mx-auto mt-5 max-w-sm text-base leading-[1.5] text-surface/65">
            The link may be old, or the address has a typo. Your cases are still safe in this browser.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/" variant="soft" icon={<ArrowLeft className="size-4" />}>
              Back to home
            </ButtonLink>
            <ButtonLink href="/app" variant="soft" className="!bg-accent !text-ink">
              Open a notice
            </ButtonLink>
          </div>
        </div>
      </div>
      <div className="relative mx-auto mt-12 w-full max-w-5xl overflow-hidden rounded-lg">
        <SwishyBand compact />
      </div>
    </div>
  )
}
