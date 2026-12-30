import { Menu } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../utils/cn.ts'
import { ThemeToggle } from '../common/ThemeToggle.tsx'

export interface TopBarProps {
  onMenuClick: () => void
  left?: ReactNode
  right?: ReactNode
  showThemeToggle?: boolean
  className?: string
}

export function TopBar({
  onMenuClick,
  left,
  right,
  showThemeToggle = true,
  className,
}: TopBarProps) {
  return (
    <header
      className={cn(
        'sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface/85 px-4 backdrop-blur-md sm:px-6 lg:px-8',
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-text-secondary transition-colors hover:bg-surface-subtle hover:text-foreground lg:hidden"
        >
          <Menu className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
        {left && <div className="min-w-0 flex-1">{left}</div>}
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        {right}
        {showThemeToggle && <ThemeToggle />}
      </div>
    </header>
  )
}
