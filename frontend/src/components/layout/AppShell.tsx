import { useState, type ReactNode } from 'react'
import { Sidebar, type SidebarNavGroup } from './Sidebar.tsx'
import { TopBar } from './TopBar.tsx'

export interface AppShellProps {
  navGroups: SidebarNavGroup[]
  activeNavId: string
  onSelectNav: (id: string) => void
  brandName?: string
  brandSubtitle?: string
  sidebarFooter?: ReactNode
  topBarLeft?: ReactNode
  topBarRight?: ReactNode
  children: ReactNode
}

export function AppShell({
  navGroups,
  activeNavId,
  onSelectNav,
  brandName,
  brandSubtitle,
  sidebarFooter,
  topBarLeft,
  topBarRight,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar
        groups={navGroups}
        activeId={activeNavId}
        onSelect={onSelectNav}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        brandName={brandName}
        brandSubtitle={brandSubtitle}
        footer={sidebarFooter}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          onMenuClick={() => setMobileOpen(true)}
          left={topBarLeft}
          right={topBarRight}
        />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  )
}
