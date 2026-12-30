import { Loader2 } from 'lucide-react'
import { cn } from '../../utils/cn.ts'

export type SpinnerSize = 'sm' | 'md' | 'lg'

export interface SpinnerProps {
  size?: SpinnerSize
  label?: string
  className?: string
}

const spinnerSizeClasses: Record<SpinnerSize, string> = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
}

export function Spinner({ size = 'md', label = 'Loading', className }: SpinnerProps) {
  return (
    <span role="status" aria-label={label} className="inline-flex items-center">
      <Loader2
        className={cn('animate-spin text-primary', spinnerSizeClasses[size], className)}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </span>
  )
}

export interface SkeletonProps {
  className?: string
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-md bg-surface-subtle',
        className,
      )}
    />
  )
}

export interface LoadingBlockProps {
  title?: string
  description?: string
  className?: string
}

export function LoadingBlock({
  title = 'Loading content...',
  description,
  className,
}: LoadingBlockProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-border bg-surface px-6 py-12 text-center',
        className,
      )}
    >
      <Spinner size="lg" label={title} />
      <p className="mt-3 text-sm font-medium text-foreground">{title}</p>
      {description && (
        <p className="mt-1 text-xs text-text-secondary">{description}</p>
      )}
    </div>
  )
}
