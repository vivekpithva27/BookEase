import type { KeyboardEvent, ReactNode } from 'react'
import { cn } from '../../utils/cn.ts'

export interface TabItem {
  id: string
  label: string
  icon?: ReactNode
  badge?: string | number
  disabled?: boolean
}

export interface TabsProps {
  items: TabItem[]
  activeTab: string
  onChange: (id: string) => void
  variant?: 'underline' | 'pill'
  className?: string
  ariaLabel?: string
}

export function Tabs({
  items,
  activeTab,
  onChange,
  variant = 'underline',
  className,
  ariaLabel = 'Tabs',
}: TabsProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const enabledIndexes = items
      .map((item, idx) => (item.disabled ? -1 : idx))
      .filter((idx) => idx !== -1)

    const currentPos = enabledIndexes.indexOf(index)
    if (currentPos === -1) return

    let targetPos: number | null = null
    if (event.key === 'ArrowRight') {
      targetPos = (currentPos + 1) % enabledIndexes.length
    } else if (event.key === 'ArrowLeft') {
      targetPos = (currentPos - 1 + enabledIndexes.length) % enabledIndexes.length
    } else if (event.key === 'Home') {
      targetPos = 0
    } else if (event.key === 'End') {
      targetPos = enabledIndexes.length - 1
    }

    if (targetPos !== null) {
      event.preventDefault()
      const nextItem = items[enabledIndexes[targetPos]]
      onChange(nextItem.id)
    }
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'flex items-center overflow-x-auto',
        variant === 'underline'
          ? 'gap-1 border-b border-border'
          : 'inline-flex gap-1 rounded-lg border border-border bg-surface-subtle p-1',
        className,
      )}
    >
      {items.map((item, index) => {
        const isActive = item.id === activeTab
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              'inline-flex shrink-0 cursor-pointer items-center gap-2 text-sm font-medium whitespace-nowrap transition-colors duration-150',
              'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary',
              'disabled:cursor-not-allowed disabled:opacity-45',
              variant === 'underline'
                ? cn(
                    'border-b-2 px-3.5 py-2.5 -mb-px',
                    isActive
                      ? 'border-primary text-primary'
                      : 'border-transparent text-text-secondary hover:border-border-strong hover:text-foreground',
                  )
                : cn(
                    'rounded-md px-3 py-1.5',
                    isActive
                      ? 'bg-surface text-foreground shadow-xs'
                      : 'text-text-secondary hover:text-foreground',
                  ),
            )}
          >
            {item.icon && (
              <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">
                {item.icon}
              </span>
            )}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[11px] leading-none font-medium',
                  isActive
                    ? 'bg-primary-soft text-primary'
                    : 'bg-surface-subtle text-text-secondary',
                  variant === 'pill' && !isActive && 'bg-surface/70',
                )}
              >
                {item.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
