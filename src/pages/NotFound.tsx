import { ArrowLeft, FileText } from 'lucide-react'

import { ButtonLink } from '../components/Button'
import { Logo } from '../components/Logo'
import { Link } from '../lib/router'

export function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4 py-16">
      <div className="w-full max-w-md text-center">
        <Link href="/" className="inline-block rounded-sm" aria-label="Kaghaz home">
          <Logo />
        </Link>
        <div className="mx-auto mt-10 grid size-14 place-items-center rounded-full bg-brand-soft text-brand">
          <FileText aria-hidden className="size-6" />
        </div>
        <p className="mt-6 text-2xs font-semibold tracking-[0.16em] text-brand uppercase">404</p>
        <h1 className="mt-2 font-display text-4xl leading-tight font-semibold tracking-[-0.02em] text-ink">This page never arrived.</h1>
        <p className="mt-3 text-base leading-7 text-muted">The link may be old, or the address has a typo. Your cases are still safe in this browser.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/" variant="outline" icon={<ArrowLeft className="size-4" />}>
            Back to home
          </ButtonLink>
          <ButtonLink href="/app">Open a notice</ButtonLink>
        </div>
      </div>
    </div>
  )
}
