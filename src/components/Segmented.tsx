import type { KeyboardEvent, ReactNode } from 'react'

import { cn } from '../lib/cn'

/**
  A row of mutually exclusive options (radio group) on a muted field.
  Arrow keys move between options.
*/
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  size = 'md',
  className,
}: {
  value: T
  onChange: (v: T) => void
  options: Array<{ value: T; label: ReactNode; icon?: ReactNode }>
  label: string
  size?: 'sm' | 'md'
  className?: string
}) {
  function onKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const next = options[(i + d + options.length) % options.length]
    onChange(next.value)
    const el = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')[(i + d + options.length) % options.length]
    el?.focus()
  }
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        'flex flex-wrap gap-0.5 rounded-md border border-line bg-subtle p-1 sm:inline-flex sm:flex-nowrap sm:gap-0',
        className,
      )}
    >
      {options.map((o, i) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              'relative inline-flex flex-1 basis-[calc(50%-0.25rem)] items-center justify-center gap-1.5 rounded-sm font-medium tracking-[0.08em] whitespace-nowrap uppercase transition-colors duration-150 sm:basis-auto sm:tracking-[0.12em]',
              size === 'sm' ? 'h-8 min-w-0 px-2 text-[10px] md:h-7' : 'h-9 px-2.5 text-[10px] sm:px-3.5 sm:text-[11px]',
              active ? 'bg-surface text-ink' : 'text-muted hover:text-ink',
            )}
          >
            {o.icon && <span className="inline-flex [&>svg]:size-3.5">{o.icon}</span>}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
