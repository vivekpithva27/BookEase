import {
  AlertCircle,
  BarChart3,
  Briefcase,
  CalendarCheck2,
  CalendarDays,
  ChevronDown,
  ContactRound,
  CreditCard,
  Eye,
  FileText,
  HelpCircle,
  Home,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Settings,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dropdown,
  EmptyState,
  LoadingBlock,
  Modal,
  SearchInput,
} from '../components/common/index.ts'
import {
  AnalyticsSection,
  QuickActionsSection,
  RecentActivitiesSection,
  StatCardsGrid,
  TodaysScheduleSection,
  UpcomingAppointmentsSection,
} from '../components/dashboard/index.ts'
import {
  AppShell,
  Grid,
  PageContainer,
  PageHeader,
  type SidebarNavGroup,
} from '../components/layout/index.ts'
import { buildIllustrativeDemoOverview } from '../data/businessDashboardDemo.ts'
import { useAuth } from '../hooks/useAuth.ts'
import { useToast } from '../hooks/useToast.ts'
import { ApiClientError } from '../services/api.ts'
import { getBusinessDashboardOverview } from '../services/dashboardService.ts'
import { NotificationBell } from '../components/notifications/NotificationBell.tsx'
import { BusinessAppointmentsPage } from './BusinessAppointmentsPage.tsx'
import { CalendarPage } from './CalendarPage.tsx'
import { InvoicesPage } from './InvoicesPage.tsx'
import { NotificationPreferencesPage } from './NotificationPreferencesPage.tsx'
import { NotificationsPage } from './NotificationsPage.tsx'
import { PaymentsPage } from './PaymentsPage.tsx'
import { ServicesPage } from './ServicesPage.tsx'
import { StaffPage } from './StaffPage.tsx'
import { StaffProfilePage } from './StaffProfilePage.tsx'
import type {
  BusinessDashboardOverview,
  BusinessSection,
} from '../types/dashboard.ts'

export interface BusinessDashboardPageProps {
  section: BusinessSection
  staffId?: string
  onNavigate: (path: string) => void
}

const SECTION_PATH_MAP: Record<BusinessSection, string> = {
  overview: '/dashboard/business',
  appointments: '/dashboard/business/appointments',
  calendar: '/dashboard/business/calendar',
  services: '/dashboard/business/services',
  staff: '/dashboard/business/staff',
  customers: '/dashboard/business/customers',
  payments: '/dashboard/business/payments',
  invoices: '/dashboard/business/invoices',
  analytics: '/dashboard/business/analytics',
  notifications: '/dashboard/business/notifications',
  settings: '/dashboard/business/settings',
}

const MODULE_META: Record<
  Exclude<BusinessSection, 'overview'>,
  { title: string; description: string }
> = {
  appointments: {
    title: 'Appointments',
    description: 'Create, reschedule, and manage customer appointments.',
  },
  calendar: {
    title: 'Calendar',
    description: 'Daily and weekly availability view across staff schedules.',
  },
  services: {
    title: 'Services',
    description: 'Define service offerings, durations, and pricing.',
  },
  staff: {
    title: 'Staff',
    description: 'Manage team members, assigned services, and working hours.',
  },
  customers: {
    title: 'Customers',
    description: 'Browse customer profiles, contact info, and booking history.',
  },
  payments: {
    title: 'Payments',
    description: 'Track recorded booking payments and settlement status.',
  },
  invoices: {
    title: 'Invoices',
    description: 'Generate and review customer billing invoices.',
  },
  analytics: {
    title: 'Analytics',
    description: 'Deep-dive operational and revenue reporting.',
  },
  notifications: {
    title: 'Notifications',
    description: 'View and manage workspace notifications.',
  },
  settings: {
    title: 'Settings',
    description: 'Business profile, booking rules, and workspace preferences.',
  },
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'BO'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function BusinessDashboardPage({
  section,
  staffId,
  onNavigate,
}: BusinessDashboardPageProps) {
  const { user, logout } = useAuth()
  const { addToast } = useToast()

  const [overview, setOverview] = useState<BusinessDashboardOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showDemoPreview, setShowDemoPreview] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const [helpOpen, setHelpOpen] = useState(false)

  const loadOverview = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await getBusinessDashboardOverview()
      setOverview(response.data)
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Failed to load business dashboard overview.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let mounted = true
    getBusinessDashboardOverview()
      .then((response) => {
        if (mounted) {
          setOverview(response.data)
          setError(null)
        }
      })
      .catch((err: unknown) => {
        if (mounted) {
          const message =
            err instanceof ApiClientError
              ? err.message
              : 'Failed to load business dashboard overview.'
          setError(message)
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const handleLogout = useCallback(async () => {
    await logout()
    addToast({
      variant: 'info',
      title: 'Signed out',
      description: 'Your session has been closed securely.',
    })
    onNavigate('/login')
  }, [logout, addToast, onNavigate])

  const handleSelectNav = useCallback(
    (id: string) => {
      if (id === 'logout') {
        void handleLogout()
        return
      }
      if (id in SECTION_PATH_MAP) {
        onNavigate(SECTION_PATH_MAP[id as BusinessSection])
      }
    },
    [handleLogout, onNavigate],
  )

  const navGroups: SidebarNavGroup[] = useMemo(
    () => [
      {
        title: 'Workspace',
        items: [
          { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
          { id: 'appointments', label: 'Appointments', icon: <CalendarCheck2 className="h-4 w-4" /> },
          { id: 'calendar', label: 'Calendar', icon: <CalendarDays className="h-4 w-4" /> },
          { id: 'services', label: 'Services', icon: <Briefcase className="h-4 w-4" /> },
          { id: 'staff', label: 'Staff', icon: <Users className="h-4 w-4" /> },
          { id: 'customers', label: 'Customers', icon: <ContactRound className="h-4 w-4" /> },
        ],
      },
      {
        title: 'Finance & Insights',
        items: [
          { id: 'payments', label: 'Payments', icon: <CreditCard className="h-4 w-4" /> },
          { id: 'invoices', label: 'Invoices', icon: <FileText className="h-4 w-4" /> },
          { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
        ],
      },
      {
        title: 'Account',
        items: [
          { id: 'settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
          { id: 'logout', label: 'Logout', icon: <LogOut className="h-4 w-4" /> },
        ],
      },
    ],
    [],
  )

  const displayData = useMemo(() => {
    if (!overview) return null
    return showDemoPreview ? buildIllustrativeDemoOverview(overview) : overview
  }, [overview, showDemoPreview])

  const ownerName =
    displayData?.workspace.ownerName ?? user?.fullName ?? 'Business Owner'
  const businessName =
    displayData?.workspace.businessName ?? user?.businessName ?? 'Your Business'
  const isDemo = displayData?.dataSource === 'demo'

  return (
    <AppShell
      navGroups={navGroups}
      activeNavId={section}
      onSelectNav={handleSelectNav}
      brandName="BookEase"
      brandSubtitle={businessName}
      topBarLeft={
        <div className="flex max-w-md items-center gap-2">
          <SearchInput
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            onClear={() => setGlobalSearch('')}
            placeholder="Search appointments, customers, staff..."
            aria-label="Global workspace search"
          />
        </div>
      }
      topBarRight={
        <div className="flex items-center gap-1.5 sm:gap-2">
          <NotificationBell
            onViewAll={() => onNavigate('/dashboard/business/notifications')}
            onNavigateEntity={(type) => {
              if (type === 'appointment') {
                onNavigate('/dashboard/business/appointments')
              } else if (type === 'payment') {
                onNavigate('/dashboard/business/payments')
              } else if (type === 'invoice') {
                onNavigate('/dashboard/business/invoices')
              }
            }}
          />

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Help and documentation"
            title="Help"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-text-secondary shadow-xs transition-colors hover:border-border-strong hover:bg-surface-subtle hover:text-foreground"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
          </button>

          <Dropdown
            label="Business profile menu"
            trigger={
              <span className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-2.5 text-sm shadow-xs transition-colors hover:border-border-strong hover:bg-surface-subtle">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary text-[11px] font-semibold text-white">
                  {getInitials(ownerName)}
                </span>
                <span className="hidden max-w-32 truncate text-xs font-medium text-foreground sm:inline">
                  {ownerName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
              </span>
            }
            items={[
              {
                id: 'settings',
                label: 'Workspace Settings',
                icon: <Settings className="h-4 w-4" />,
                onSelect: () => onNavigate('/dashboard/business/settings'),
              },
              {
                id: 'landing',
                label: 'Public Landing Page',
                icon: <Home className="h-4 w-4" />,
                onSelect: () => onNavigate('/'),
              },
              {
                id: 'logout',
                label: 'Log Out',
                icon: <LogOut className="h-4 w-4" />,
                danger: true,
                dividerBefore: true,
                onSelect: () => {
                  void handleLogout()
                },
              },
            ]}
          />
        </div>
      }
      sidebarFooter={
        <div className="rounded-lg border border-border bg-surface-subtle/60 px-3 py-2">
          <p className="truncate text-xs font-semibold text-foreground">
            {businessName}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-text-secondary">
            {displayData?.workspace.businessType ?? user?.businessType ?? 'Business Owner'}
          </p>
        </div>
      }
    >
      <PageContainer>
        {section === 'appointments' ? (
          <BusinessAppointmentsPage />
        ) : section === 'calendar' ? (
          <CalendarPage
            onAddAppointment={() => onNavigate('/dashboard/business/appointments')}
          />
        ) : section === 'payments' ? (
          <PaymentsPage />
        ) : section === 'invoices' ? (
          <InvoicesPage />
        ) : section === 'notifications' ? (
          <NotificationsPage
            onNavigateEntity={(type) => {
              if (type === 'appointment') {
                onNavigate('/dashboard/business/appointments')
              } else if (type === 'payment') {
                onNavigate('/dashboard/business/payments')
              } else if (type === 'invoice') {
                onNavigate('/dashboard/business/invoices')
              }
            }}
          />
        ) : section === 'settings' ? (
          <NotificationPreferencesPage />
        ) : section === 'services' ? (
          <ServicesPage />
        ) : section === 'staff' && staffId ? (
          <StaffProfilePage
            staffId={staffId}
            onBack={() => onNavigate('/dashboard/business/staff')}
          />
        ) : section === 'staff' ? (
          <StaffPage
            onViewProfile={(id) => onNavigate(`/dashboard/business/staff/${id}`)}
          />
        ) : section === 'overview' ? (
          <>
            <PageHeader
              title={`Welcome back, ${ownerName}!`}
              description="Here's what's happening with your business today."
              badge={
                <Badge variant={isDemo ? 'secondary' : 'primary'} dot>
                  {isDemo ? 'Demo Preview' : 'Live Workspace'}
                </Badge>
              }
              actions={
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    variant={showDemoPreview ? 'secondary' : 'outline'}
                    size="sm"
                    leftIcon={<Eye className="h-4 w-4" />}
                    onClick={() => setShowDemoPreview((prev) => !prev)}
                  >
                    {showDemoPreview ? 'Back to Live Data' : 'Preview Demo Data'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<RefreshCw className="h-4 w-4" />}
                    onClick={() => void loadOverview()}
                    loading={loading}
                  >
                    Refresh
                  </Button>
                </div>
              }
            />

            {loading && !displayData && (
              <LoadingBlock
                title="Loading your business dashboard..."
                description="Fetching authenticated workspace metrics from BookEase API."
              />
            )}

            {error && !loading && (
              <Card className="border-danger-border">
                <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        Unable to load dashboard overview
                      </p>
                      <p className="mt-1 text-xs text-text-secondary">{error}</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => void loadOverview()}>
                    Retry
                  </Button>
                </CardContent>
              </Card>
            )}

            {displayData && (
              <div className="space-y-6">
                {showDemoPreview && (
                  <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-secondary/30 bg-secondary-soft px-4 py-3 text-xs sm:flex-row sm:items-center">
                    <p className="text-foreground">
                      <strong>Illustrative Demo Preview Active:</strong> Sample metrics,
                      charts, appointments, and activities are shown so you can verify
                      visualizations before Step 06+ modules are built.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowDemoPreview(false)}
                    >
                      Return to Live Data
                    </Button>
                  </div>
                )}

                <StatCardsGrid metrics={displayData.metrics} isDemo={isDemo} />

                <QuickActionsSection
                  onSelectSection={(target) =>
                    onNavigate(SECTION_PATH_MAP[target])
                  }
                />

                <AnalyticsSection charts={displayData.charts} isDemo={isDemo} />

                <UpcomingAppointmentsSection
                  appointments={displayData.upcomingAppointments}
                  isDemo={isDemo}
                  globalSearch={globalSearch}
                />

                <Grid cols={2} gap="md">
                  <TodaysScheduleSection
                    schedule={displayData.todaysSchedule}
                    isDemo={isDemo}
                  />
                  <RecentActivitiesSection
                    activities={displayData.recentActivities}
                    isDemo={isDemo}
                  />
                </Grid>
              </div>
            )}
          </>
        ) : (
          <>
            <PageHeader
              title={MODULE_META[section].title}
              description={MODULE_META[section].description}
              badge={<Badge variant="neutral">Planned Module</Badge>}
              actions={
                <Button
                  variant="outline"
                  onClick={() => onNavigate('/dashboard/business')}
                >
                  Back to Overview
                </Button>
              }
            />
            <Card>
              <CardHeader>
                <CardTitle>{MODULE_META[section].title} Module</CardTitle>
                <CardDescription>
                  Reserved route for {businessName}.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <EmptyState
                  icon={<Briefcase className="h-6 w-6" />}
                  title={`${MODULE_META[section].title} will be built in upcoming steps`}
                  description="This navigation route is active and role-protected for Business Owners. Full CRUD and database models will be connected in subsequent phases."
                  action={
                    <Button onClick={() => onNavigate('/dashboard/business')}>
                      Return to Overview
                    </Button>
                  }
                />
              </CardContent>
            </Card>
          </>
        )}
      </PageContainer>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Business Dashboard Guide"
        description="Step 05 overview and data source status."
        footer={
          <Button variant="outline" onClick={() => setHelpOpen(false)}>
            Close
          </Button>
        }
      >
        <div className="space-y-3 text-sm text-text-secondary">
          <p>
            This Business Owner Dashboard connects directly to{' '}
            <code className="font-mono text-xs text-foreground">
              GET /api/v1/dashboard/business/overview
            </code>{' '}
            using your authenticated HttpOnly session cookie.
          </p>
          <p>
            Because Appointments, Services, Staff, Customers, and Payments models are
            scheduled for upcoming steps, live metrics default to zero until those
            collections are implemented. Use <strong>Preview Demo Data</strong> in the
            header to inspect charts, tables, timelines, and activity feeds.
          </p>
        </div>
      </Modal>
    </AppShell>
  )
}
