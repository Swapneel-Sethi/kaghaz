import { cn } from '../lib/cn'

/** The Kaghaz mark: a small square with the serif K, then the wordmark. */
export function Logo({ className, dark, compact }: { className?: string; dark?: boolean; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        aria-hidden
        className={cn(
          'grid size-7 shrink-0 place-items-center rounded-sm text-[17px] leading-none',
          dark ? 'bg-surface text-ink' : 'bg-ink text-surface',
        )}
      >
        <span className="-mt-px translate-x-px">K</span>
      </span>
      {!compact && (
        <span className={cn('text-[22px] leading-none font-medium tracking-[-0.01em]', dark ? 'text-surface' : 'text-ink')}>
          Kaghaz
        </span>
      )}
    </span>
  )
}
