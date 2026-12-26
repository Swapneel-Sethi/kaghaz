import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'

import { ButtonLink } from '../components/Button'
import { Logo } from '../components/Logo'
import { Link } from '../lib/router'

export function AppShell({ children, showNew = true }: { children: ReactNode; showNew?: boolean }) {
  return (
    <div className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="rounded-sm" aria-label="Kaghaz home">
            <Logo />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="App">
            <Link href="/#how" className="hidden rounded-sm px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink sm:inline-block">
              How it works
            </Link>
            <Link href="/app" className="rounded-sm px-3 py-2 text-sm font-semibold text-ink transition-colors hover:text-brand">
              Cases
            </Link>
            {showNew && (
              <ButtonLink href="/app" size="sm" icon={<Plus className="size-3.5" />}>
                New notice
              </ButtonLink>
            )}
          </nav>
        </div>
      </header>
      {children}
      <footer className="mx-auto max-w-6xl px-4 pb-8 sm:px-6">
        <p className="border-t border-line pt-5 text-xs leading-5 text-muted">
          Kaghaz gives general information and document help, not legal, tax or financial advice. Your cases stay in this browser.{' '}
          <Link href="/" className="font-semibold text-body underline decoration-line underline-offset-2 hover:text-brand">
            About Kaghaz
          </Link>
        </p>
      </footer>
    </div>
  )
}
