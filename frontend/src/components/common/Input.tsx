import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../utils/cn.ts'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  hint?: string
  error?: string
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  wrapperClassName?: string
}

export function Input({
  id,
  label,
  hint,
  error,
  leftIcon,
  rightIcon,
  required,
  className,
  wrapperClassName,
  ...props
}: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const messageId = `${inputId}-message`
  const hasMessage = Boolean(error || hint)

  return (
    <div className={cn('w-full', wrapperClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-foreground"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-danger" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div className="relative flex items-center">
        {leftIcon && (
          <span
            className="pointer-events-none absolute left-3 inline-flex text-text-muted"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}

        <input
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={hasMessage ? messageId : undefined}
          className={cn(
            'h-10 w-full rounded-lg border bg-surface text-sm text-foreground shadow-xs transition-colors duration-150',
            'placeholder:text-text-muted',
            'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary',
            'disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-65',
            error
              ? 'border-danger focus-visible:outline-danger'
              : 'border-border hover:border-border-strong',
            leftIcon ? 'pl-9.5' : 'pl-3.5',
            rightIcon ? 'pr-9.5' : 'pr-3.5',
            className,
          )}
          {...props}
        />

        {rightIcon && (
          <span className="absolute right-3 inline-flex text-text-muted">
            {rightIcon}
          </span>
        )}
      </div>

      {hasMessage && (
        <p
          id={messageId}
          role={error ? 'alert' : undefined}
          className={cn(
            'mt-1.5 text-xs',
            error ? 'text-danger-text' : 'text-text-secondary',
          )}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  )
}
