import { CalendarCheck2, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../utils/cn.ts'

export interface SidebarNavItem {
  id: string
  label: string
  icon?: ReactNode
  badge?: string | number
  disabled?: boolean
}

export interface SidebarNavGroup {
  title?: string
  items: SidebarNavItem[]
}

export interface SidebarProps {
  groups: SidebarNavGroup[]
  activeId: string
  onSelect: (id: string) => void
  mobileOpen: boolean
  onMobileClose: () => void
  collapsed?: boolean
  onToggleCollapse?: () => void
  brandName?: string
  brandSubtitle?: string
  footer?: ReactNode
}

export function Sidebar({
  groups,
  activeId,
  onSelect,
  mobileOpen,
  onMobileClose,
  collapsed = false,
  onToggleCollapse,
  brandName = 'BookEase',
  brandSubtitle,
  footer,
}: SidebarProps) {
  const renderNav = (isMobileDrawer: boolean) => {
    const isCollapsed = !isMobileDrawer && collapsed

    return (
      <div className="flex h-full flex-col bg-surface border-r border-border">
        {/* Brand header */}
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-border px-4',
            isCollapsed ? 'justify-center' : 'justify-between gap-2',
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <CalendarCheck2 className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight text-foreground">
                  {brandName}
                </p>
                {brandSubtitle && (
                  <p className="truncate text-[11px] text-text-secondary">
                    {brandSubtitle}
                  </p>
                )}
              </div>
            )}
          </div>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onMobileClose}
              aria-label="Close navigation menu"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-text-secondary hover:bg-surface-subtle hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Navigation groups */}
        <nav
          aria-label="Sidebar navigation"
          className="flex-1 space-y-6 overflow-y-auto px-3 py-4"
        >
          {groups.map((group, groupIndex) => (
            <div key={group.title ?? `group-${groupIndex}`}>
              {group.title && !isCollapsed && (
                <p className="mb-2 px-2.5 text-[11px] font-semibold tracking-wider text-text-muted uppercase">
                  {group.title}
                </p>
              )}
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const isActive = item.id === activeId
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        disabled={item.disabled}
                        title={isCollapsed ? item.label : undefined}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => {
                          onSelect(item.id)
                          if (isMobileDrawer) {
                            onMobileClose()
                          }
                        }}
                        className={cn(
                          'flex w-full cursor-pointer items-center rounded-lg text-sm font-medium transition-colors duration-150',
                          'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary',
                          'disabled:cursor-not-allowed disabled:opacity-45',
                          isCollapsed
                            ? 'h-9.5 justify-center px-0'
                            : 'gap-2.5 px-2.5 py-2',
                          isActive
                            ? 'bg-primary-soft text-primary'
                            : 'text-text-secondary hover:bg-surface-subtle hover:text-foreground',
                        )}
                      >
                        {item.icon && (
                          <span
                            className={cn(
                              'inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center',
                              isActive ? 'text-primary' : 'text-text-muted',
                            )}
                            aria-hidden="true"
                          >
                            {item.icon}
                          </span>
                        )}
                        {!isCollapsed && (
                          <>
                            <span className="truncate">{item.label}</span>
                            {item.badge !== undefined && (
                              <span
                                className={cn(
                                  'ml-auto rounded-full px-1.5 py-0.5 text-[11px] leading-none font-medium',
                                  isActive
                                    ? 'bg-primary/15 text-primary'
                                    : 'bg-surface-subtle text-text-secondary',
                                )}
                              >
                                {item.badge}
                              </span>
                            )}
                          </>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Footer & collapse control */}
        <div className="shrink-0 border-t border-border p-3 space-y-2">
          {footer && !isCollapsed && <div>{footer}</div>}
          {!isMobileDrawer && onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={cn(
                'flex w-full cursor-pointer items-center rounded-lg py-2 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-subtle hover:text-foreground',
                isCollapsed ? 'justify-center px-0' : 'gap-2 px-2.5',
              )}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <>
                  <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                  <span>Collapse sidebar</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 transition-[width] duration-200 lg:sticky lg:top-0 lg:block lg:h-screen',
          collapsed ? 'lg:w-18' : 'lg:w-64',
        )}
      >
        {renderNav(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-lg">
            {renderNav(true)}
          </aside>
        </div>
      )}
    </>
  )
}
