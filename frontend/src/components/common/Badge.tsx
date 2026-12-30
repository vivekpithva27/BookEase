import type { HTMLAttributes } from 'react'
import { cn } from '../../utils/cn.ts'

export type BadgeVariant =
  | 'neutral'
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'danger'

export type BadgeSize = 'sm' | 'md'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  size?: BadgeSize
  dot?: boolean
}

const badgeVariantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-subtle text-text-secondary border-border',
  primary: 'bg-primary-soft text-primary border-primary/20',
  secondary: 'bg-secondary-soft text-secondary border-secondary/20',
  success: 'bg-success-soft text-success-text border-success-border',
  warning: 'bg-warning-soft text-warning-text border-warning-border',
  danger: 'bg-danger-soft text-danger-text border-danger-border',
}

const dotColorClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-text-muted',
  primary: 'bg-primary',
  secondary: 'bg-secondary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
}

const badgeSizeClasses: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-[11px] gap-1.5',
  md: 'px-2.5 py-1 text-xs gap-1.5',
}

export function Badge({
  variant = 'neutral',
  size = 'md',
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border font-medium whitespace-nowrap',
        badgeVariantClasses[variant],
        badgeSizeClasses[size],
        className,
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dotColorClasses[variant])}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  )
}
