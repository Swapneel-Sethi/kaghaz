import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'

import { NavPill } from '../components/NavPill'
import { Logo } from '../components/Logo'
import { MarqueeStrip, SwishyBand } from '../components/Kinetic'
import { Link } from '../lib/router'

export function AppShell({ children, showNew = true }: { children: ReactNode; showNew?: boolean }) {
  return (
    <div className="min-h-dvh bg-canvas">
      <NavPill
        links={[
          { label: 'How it works', href: '/#how' },
          { label: 'Cases', href: '/app' },
        ]}
        cta={showNew ? { label: 'New notice', href: '/app', icon: <Plus className="size-3.5" /> } : { label: 'Open a notice', href: '/app' }}
      />
      {children}
      <SwishyBand compact className="mt-12 sm:mt-16" />
      <MarqueeStrip compact />
      <footer className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
        <div className="flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="w-fit rounded-sm" aria-label="Kaghaz home">
            <Logo />
          </Link>
          <p className="max-w-xl text-xs leading-[1.55] text-muted">
            Kaghaz gives general information and document help, not legal, tax or financial advice. Your cases stay in this browser.{' '}
            <Link href="/" className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
              About Kaghaz
            </Link>
          </p>
        </div>
      </footer>
    </div>
  )
}
