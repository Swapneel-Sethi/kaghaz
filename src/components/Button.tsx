import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { Link } from '../lib/router'
import { Spinner } from './Spinner'

export type ButtonVariant = 'primary' | 'soft' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-surface hover:bg-brand-hover active:bg-brand-press disabled:bg-brand/40',
  soft: 'bg-surface text-ink border border-line hover:border-ink/40 disabled:text-faint',
  outline: 'bg-transparent text-ink border border-ink/30 hover:border-ink hover:bg-ink hover:text-surface disabled:border-line disabled:text-faint disabled:hover:bg-transparent disabled:hover:text-faint',
  ghost: 'bg-transparent text-body hover:bg-subtle hover:text-ink disabled:text-faint',
  danger: 'bg-transparent text-danger border border-danger/40 hover:bg-danger-soft disabled:opacity-50',
}

const sizes: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-[11px]',
  sm: 'h-8 px-3.5 text-[11px]',
  md: 'h-10 px-5 text-xs',
  lg: 'h-12 px-7 text-xs',
}

/** Static look of each interactive state, so /styleguide can show them side by side. */
export const forcedState: Record<ButtonVariant, Record<'hover' | 'focus' | 'active', string>> = {
  primary: { hover: '!bg-brand-hover', focus: 'outline-2 outline-offset-2 outline-ink', active: '!bg-brand-press' },
  soft: { hover: '!border-ink/40', focus: 'outline-2 outline-offset-2 outline-ink', active: '!bg-subtle' },
  outline: { hover: '!bg-ink !text-surface', focus: 'outline-2 outline-offset-2 outline-ink', active: '!bg-ink' },
  ghost: { hover: '!bg-subtle !text-ink', focus: 'outline-2 outline-offset-2 outline-ink', active: '!bg-subtle' },
  danger: { hover: '!bg-danger-soft', focus: 'outline-2 outline-offset-2 outline-ink', active: '!bg-danger-soft' },
}

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
  return cn(
    'relative inline-flex select-none items-center justify-center rounded-sm whitespace-nowrap',
    'button-caps transition-colors duration-150 ease-out disabled:pointer-events-none',
    variants[variant],
    sizes[size],
    className,
  )
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  icon?: ReactNode
  iconRight?: ReactNode
}

/** The one button. `loading` keeps its width and swaps the icon for a spinner. */
export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'primary', size = 'md', loading, icon, iconRight, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass(variant, size, className)}
      {...rest}
    >
      {loading ? <Spinner className="size-3.5" /> : icon}
      {children}
      {iconRight}
    </button>
  )
})

/** Same look, as an in-app link. */
export function ButtonLink({
  href,
  variant = 'primary',
  size = 'md',
  className,
  children,
  icon,
  iconRight,
  ...rest
}: {
  href: string
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  children: ReactNode
  icon?: ReactNode
  iconRight?: ReactNode
  'aria-label'?: string
}) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
      {iconRight}
    </Link>
  )
}

export function IconButton({
  label,
  className,
  children,
  size = 'md',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; size?: 'sm' | 'md' }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'relative inline-grid shrink-0 place-items-center rounded-sm text-muted transition-colors duration-150 hover:bg-subtle hover:text-ink active:bg-line-soft disabled:opacity-40',
        size === 'sm' ? 'size-10 md:size-8' : 'size-10',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
