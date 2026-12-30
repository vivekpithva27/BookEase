import {
  Building2,
  CalendarDays,
  Home,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/common/index.ts'
import {
  AppShell,
  Grid,
  PageContainer,
  PageHeader,
  type SidebarNavGroup,
} from '../components/layout/index.ts'
import { useAuth } from '../hooks/useAuth.ts'
import { useToast } from '../hooks/useToast.ts'
import type { UserRole } from '../types/api.ts'
import { ROLE_LABELS } from '../types/auth.ts'

export interface DashboardPlaceholderPageProps {
  expectedRole: UserRole
  onNavigate: (path: string) => void
}

const DASHBOARD_COPY: Record<
  UserRole,
  { title: string; description: string; badgeVariant: 'primary' | 'success' | 'secondary' }
> = {
  business_owner: {
    title: 'Business Dashboard',
    description:
      'Authenticated Business Owner workspace placeholder. Business, service, staff, and booking modules will be added in future steps.',
    badgeVariant: 'primary',
  },
  customer: {
    title: 'Customer Dashboard',
    description:
      'Authenticated Customer workspace placeholder. Service discovery, booking history, and invoices will be added in future steps.',
    badgeVariant: 'success',
  },
  platform_admin: {
    title: 'Admin Dashboard',
    description:
      'Authenticated Platform Administrator workspace placeholder. Platform governance and monitoring tools will be added in future steps.',
    badgeVariant: 'secondary',
  },
}

export function DashboardPlaceholderPage({
  expectedRole,
  onNavigate,
}: DashboardPlaceholderPageProps) {
  const { user, logout } = useAuth()
  const { addToast } = useToast()
  const [loggingOut, setLoggingOut] = useState(false)

  const copy = DASHBOARD_COPY[expectedRole]

  const navGroups: SidebarNavGroup[] = [
    {
      title: 'Workspace',
      items: [
        {
          id: 'overview',
          label: copy.title,
          icon: <LayoutDashboard className="h-4 w-4" />,
        },
        {
          id: 'home',
          label: 'Public Landing Page',
          icon: <Home className="h-4 w-4" />,
        },
      ],
    },
    {
      title: 'Upcoming Modules',
      items: [
        {
          id: 'calendar',
          label: 'Appointments (Planned)',
          icon: <CalendarDays className="h-4 w-4" />,
          disabled: true,
        },
      ],
    },
  ]

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await logout()
      addToast({
        variant: 'info',
        title: 'Signed out',
        description: 'Your session cookies have been cleared.',
      })
      onNavigate('/login')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <AppShell
      navGroups={navGroups}
      activeNavId="overview"
      onSelectNav={(id) => {
        if (id === 'home') onNavigate('/')
      }}
      brandName="BookEase"
      brandSubtitle={ROLE_LABELS[expectedRole]}
      topBarLeft={
        <div className="flex items-center gap-2.5">
          <span className="truncate text-sm font-semibold text-foreground">
            {copy.title}
          </span>
          <Badge variant={copy.badgeVariant} size="sm" className="hidden sm:inline-flex">
            {ROLE_LABELS[expectedRole]}
          </Badge>
        </div>
      }
      topBarRight={
        <Button
          variant="outline"
          size="sm"
          loading={loggingOut}
          leftIcon={<LogOut className="h-3.5 w-3.5" />}
          onClick={handleLogout}
        >
          Log Out
        </Button>
      }
    >
      <PageContainer>
        <PageHeader
          title={copy.title}
          description={copy.description}
          badge={
            <Badge variant={copy.badgeVariant} dot>
              Authenticated
            </Badge>
          }
          actions={
            <Button
              variant="outline"
              leftIcon={<Home className="h-4 w-4" />}
              onClick={() => onNavigate('/')}
            >
              Landing Page
            </Button>
          }
        />

        {user && (
          <Grid cols={3} gap="md">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <User className="h-4 w-4 text-primary" aria-hidden="true" />
                  Account Details
                </CardTitle>
                <CardDescription>Loaded securely via /api/v1/auth/me</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div>
                  <span className="text-xs text-text-muted">Full Name</span>
                  <p className="font-medium text-foreground">{user.fullName}</p>
                </div>
                <div>
                  <span className="text-xs text-text-muted">Email</span>
                  <p className="font-medium text-foreground">{user.email}</p>
                </div>
                <div>
                  <span className="text-xs text-text-muted">Phone</span>
                  <p className="font-medium text-foreground">{user.phone}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                  Role &amp; Session
                </CardTitle>
                <CardDescription>Verified by backend JWT middleware</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div>
                  <span className="text-xs text-text-muted">Assigned Role</span>
                  <p className="mt-1">
                    <Badge variant={copy.badgeVariant} dot>
                      {ROLE_LABELS[user.role]}
                    </Badge>
                  </p>
                </div>
                <div>
                  <span className="text-xs text-text-muted">Storage Strategy</span>
                  <p className="font-medium text-foreground">HttpOnly Cookies</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
                  Profile Metadata
                </CardTitle>
                <CardDescription>Placeholder for Step 05+ modules</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {user.businessName ? (
                  <>
                    <div>
                      <span className="text-xs text-text-muted">Business Name</span>
                      <p className="font-medium text-foreground">{user.businessName}</p>
                    </div>
                    <div>
                      <span className="text-xs text-text-muted">Business Type</span>
                      <p className="font-medium text-foreground">{user.businessType}</p>
                    </div>
                  </>
                ) : (
                  <p className="text-text-secondary">
                    No business profile fields associated with this role.
                  </p>
                )}
              </CardContent>
            </Card>
          </Grid>
        )}
      </PageContainer>
    </AppShell>
  )
}
