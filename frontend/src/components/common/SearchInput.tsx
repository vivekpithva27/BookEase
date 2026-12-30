import { Search, X } from 'lucide-react'
import { useId, type InputHTMLAttributes } from 'react'
import { cn } from '../../utils/cn.ts'

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string
  onClear?: () => void
  wrapperClassName?: string
}

export function SearchInput({
  id,
  label,
  value,
  onClear,
  placeholder = 'Search...',
  className,
  wrapperClassName,
  ...props
}: SearchInputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hasValue = typeof value === 'string' ? value.length > 0 : Boolean(value)

  return (
    <div className={cn('w-full', wrapperClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-foreground"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3 h-4 w-4 text-text-muted"
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="search"
          value={value}
          placeholder={placeholder}
          aria-label={props['aria-label'] ?? label ?? placeholder}
          className={cn(
            'h-10 w-full rounded-lg border border-border bg-surface pr-9 pl-9.5 text-sm text-foreground shadow-xs transition-colors duration-150',
            'placeholder:text-text-muted',
            'hover:border-border-strong',
            'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary',
            '[&::-webkit-search-cancel-button]:hidden',
            className,
          )}
          {...props}
        />
        {hasValue && onClear && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="absolute right-2.5 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-subtle hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  )
}
