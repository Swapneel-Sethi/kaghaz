import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { ButtonLink } from './Button'
import { Logo } from './Logo'
import { Link } from '../lib/router'

export type NavLink = { label: string; href: string }

/**
  The centered charcoal capsule from the DeepJudge system: logo lead, quiet
  links, one light control. Sticky pages wrap it; the pill itself is an object
  on the paper field, not a full-width band.
*/
export function NavPill({
  links,
  cta,
  sticky = true,
}: {
  links: NavLink[]
  cta: { label: string; href: string; icon?: ReactNode }
  sticky?: boolean
}) {
  return (
    <div className={cn('pointer-events-none flex justify-center px-4 pt-4', sticky && 'sticky top-4 z-40')}>
      <div className="pointer-events-auto flex h-13 max-w-full items-center gap-1 rounded-lg bg-navy p-1.5 pl-4 text-surface sm:gap-2 sm:pr-1.5">
        <Link href="/" className="rounded-sm" aria-label="Kaghaz home">
          <Logo dark />
        </Link>
        <nav className="hidden items-center gap-0.5 sm:flex" aria-label="Main">
          {links.map((link) => (
            <Link
              key={link.href + link.label}
              href={link.href}
              className="rounded-sm px-3 py-2 text-sm leading-[1.2] text-surface/70 transition-colors hover:text-surface"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <ButtonLink
          href={cta.href}
          size="sm"
          variant="soft"
          className="ml-1 border-transparent bg-surface text-ink hover:border-surface sm:ml-2"
          icon={cta.icon}
        >
          {cta.label}
        </ButtonLink>
      </div>
    </div>
  )
}
