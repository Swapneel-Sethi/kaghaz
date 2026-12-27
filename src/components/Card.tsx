import type { HTMLAttributes, ReactNode } from 'react'

import { cn } from '../lib/cn'

/** Cream sheet on the paper field. Separation comes from value and rules, not shadow. */
export function Card({
  rule,
  interactive,
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { rule?: boolean; interactive?: boolean }) {
  return (
    <div
      className={cn(
        'relative rounded-lg border border-line bg-surface',
        rule && 'overflow-hidden before:absolute before:inset-y-0 before:left-0 before:w-[2px] before:bg-accent',
        interactive && 'transition-colors duration-150 hover:border-ink/35',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

export function CardTitle({ icon, children, action }: { icon?: ReactNode; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-sm font-medium text-ink">
        {icon}
        {children}
      </h2>
      {action}
    </div>
  )
}
