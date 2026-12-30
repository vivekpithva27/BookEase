import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '../../utils/cn.ts'

export interface DropdownItem {
  id: string
  label: string
  icon?: ReactNode
  danger?: boolean
  disabled?: boolean
  dividerBefore?: boolean
  onSelect: () => void
}

export interface DropdownProps {
  trigger: ReactNode
  items: DropdownItem[]
  align?: 'left' | 'right'
  className?: string
  menuClassName?: string
  label?: string
}

export function Dropdown({
  trigger,
  items,
  align = 'right',
  className,
  menuClassName,
  label = 'Options menu',
}: DropdownProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      <div
        role="button"
        tabIndex={0}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            setOpen((prev) => !prev)
          }
        }}
        className="inline-flex cursor-pointer rounded-lg"
      >
        {trigger}
      </div>

      {open && (
        <div
          role="menu"
          className={cn(
            'animate-modal-enter absolute z-40 mt-2 min-w-48 overflow-hidden rounded-xl border border-border bg-surface-elevated p-1.5 shadow-md',
            align === 'right' ? 'right-0' : 'left-0',
            menuClassName,
          )}
        >
          {items.map((item) => (
            <div key={item.id}>
              {item.dividerBefore && (
                <div className="my-1.5 border-t border-border" role="separator" />
              )}
              <button
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  item.onSelect()
                  setOpen(false)
                }}
                className={cn(
                  'flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors duration-100',
                  'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary',
                  'disabled:cursor-not-allowed disabled:opacity-50',
                  item.danger
                    ? 'text-danger-text hover:bg-danger-soft'
                    : 'text-foreground hover:bg-surface-subtle',
                )}
              >
                {item.icon && (
                  <span
                    className={cn(
                      'inline-flex h-4 w-4 shrink-0 items-center justify-center',
                      item.danger ? 'text-danger' : 'text-text-muted',
                    )}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                )}
                <span>{item.label}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
