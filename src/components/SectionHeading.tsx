import { cn } from '../lib/cn'
import { Reveal } from './Reveal'

export function SectionHeading({ eyebrow, title, sub, dark, className }: { eyebrow?: string; title: string; sub?: string; dark?: boolean; className?: string }) {
  return (
    <Reveal className={cn('mx-auto max-w-[720px] text-center', className)}>
      {eyebrow && <p className={cn('label-caps', dark ? 'text-accent' : 'text-muted')}>{eyebrow}</p>}
      <h2 className={cn('mt-4 text-[38px] leading-[0.95] font-normal tracking-[-0.035em] text-balance sm:text-[52px]', dark ? 'text-surface' : 'text-ink')}>{title}</h2>
      {sub && <p className={cn('mx-auto mt-5 max-w-xl text-base leading-[1.5] text-pretty', dark ? 'text-surface/65' : 'text-muted')}>{sub}</p>}
    </Reveal>
  )
}
