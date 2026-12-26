import { cn } from '../lib/cn'

/** The Kaghaz mark: a seal-red stamp with a quill stroke, then the serif wordmark. */
export function Logo({ className, dark, compact }: { className?: string; dark?: boolean; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-md bg-brand text-surface shadow-card">
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none">
          <path d="M7.5 5v14M7.5 12.2 14.8 5M10.6 9.2 16 19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {!compact && (
        <span className={cn('font-display text-[23px] leading-none font-semibold tracking-[-0.02em]', dark ? 'text-surface' : 'text-ink')}>
          Kaghaz
        </span>
      )}
    </span>
  )
}
