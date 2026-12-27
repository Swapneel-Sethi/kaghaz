import { ArrowLeft } from 'lucide-react'

import { ButtonLink } from '../components/Button'
import { Logo } from '../components/Logo'
import { Link } from '../lib/router'

export function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4 py-16">
      <div className="w-full max-w-lg text-center">
        <Link href="/" className="inline-block rounded-sm" aria-label="Kaghaz home">
          <Logo />
        </Link>
        <p className="label-caps mt-12 text-muted">404</p>
        <h1 className="mt-4 text-[44px] leading-[0.95] font-normal tracking-[-0.035em] text-ink text-balance sm:text-[64px]">This page never arrived.</h1>
        <p className="mx-auto mt-5 max-w-sm text-base leading-[1.5] text-muted">The link may be old, or the address has a typo. Your cases are still safe in this browser.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/" variant="outline" icon={<ArrowLeft className="size-4" />}>
            Back to home
          </ButtonLink>
          <ButtonLink href="/app">Open a notice</ButtonLink>
        </div>
      </div>
    </div>
  )
}
