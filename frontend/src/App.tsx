import {
  ArrowLeft,
  Bell,
  Component,
  FormInput,
  LayoutGrid,
  Sparkles,
  Table2,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { ProtectedRoute } from './components/auth/ProtectedRoute.tsx'
import { Badge, Button, ToastProvider } from './components/common/index.ts'
import { AppShell, type SidebarNavGroup } from './components/layout/index.ts'
import { useAuth } from './hooks/useAuth.ts'
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx'
import { BusinessDashboardPage } from './pages/BusinessDashboardPage.tsx'
import { CustomerDashboardPage } from './pages/CustomerDashboardPage.tsx'
import {
  DesignSystemPage,
  type ShowcaseSection,
} from './pages/DesignSystemPage.tsx'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.tsx'
import { LandingPage } from './pages/LandingPage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { RegisterPage } from './pages/RegisterPage.tsx'
import { ResetPasswordPage } from './pages/ResetPasswordPage.tsx'
import { StaffInviteAcceptPage } from './pages/StaffInviteAcceptPage.tsx'
import type { AdminSection } from './types/admin.ts'
import { USER_ROLES } from './types/api.ts'
import { ROLE_DASHBOARD_ROUTES } from './types/auth.ts'
import type { BusinessSection } from './types/dashboard.ts'

type AppRoute =
  | '/'
  | '/login'
  | '/register'
  | '/forgot-password'
  | '/reset-password'
  | '/staff-invite'
  | '/dashboard/business'
  | '/dashboard/customer'
  | '/dashboard/admin'
  | '/design-system'

const BUSINESS_SUBSECTIONS: Record<string, BusinessSection> = {
  '/dashboard/business': 'overview',
  '/dashboard/business/appointments': 'appointments',
  '/dashboard/business/calendar': 'calendar',
  '/dashboard/business/services': 'services',
  '/dashboard/business/staff': 'staff',
  '/dashboard/business/customers': 'customers',
  '/dashboard/business/payments': 'payments',
  '/dashboard/business/invoices': 'invoices',
  '/dashboard/business/analytics': 'analytics',
  '/dashboard/business/notifications': 'notifications',
  '/dashboard/business/settings': 'settings',
}

const ADMIN_SUBSECTIONS: Record<string, AdminSection> = {
  '/dashboard/admin': 'overview',
  '/dashboard/admin/users': 'users',
  '/dashboard/admin/businesses': 'businesses',
  '/dashboard/admin/appointments': 'appointments',
  '/dashboard/admin/payments': 'payments',
  '/dashboard/admin/activity': 'activity',
  '/dashboard/admin/settings': 'settings',
}

function getRouteFromPathname(pathname: string): {
  route: AppRoute
  businessSection: BusinessSection
  adminSection: AdminSection
  staffId?: string
} {
  if (pathname in ADMIN_SUBSECTIONS) {
    return {
      route: '/dashboard/admin',
      businessSection: 'overview',
      adminSection: ADMIN_SUBSECTIONS[pathname],
    }
  }
  if (pathname.startsWith('/dashboard/business/staff/')) {
    const id = pathname.slice('/dashboard/business/staff/'.length).split('/')[0]
    if (id) {
      return {
        route: '/dashboard/business',
        businessSection: 'staff',
        adminSection: 'overview',
        staffId: decodeURIComponent(id),
      }
    }
  }
  if (pathname in BUSINESS_SUBSECTIONS) {
    return {
      route: '/dashboard/business',
      businessSection: BUSINESS_SUBSECTIONS[pathname],
      adminSection: 'overview',
    }
  }
  if (pathname === '/login') {
    return { route: '/login', businessSection: 'overview', adminSection: 'overview' }
  }
  if (pathname === '/register' || pathname === '/get-started') {
    return { route: '/register', businessSection: 'overview', adminSection: 'overview' }
  }
  if (pathname === '/forgot-password') {
    return {
      route: '/forgot-password',
      businessSection: 'overview',
      adminSection: 'overview',
    }
  }
  if (pathname === '/reset-password') {
    return {
      route: '/reset-password',
      businessSection: 'overview',
      adminSection: 'overview',
    }
  }
  if (pathname === '/staff-invite') {
    return {
      route: '/staff-invite',
      businessSection: 'overview',
      adminSection: 'overview',
    }
  }
  if (pathname === '/dashboard/customer') {
    return {
      route: '/dashboard/customer',
      businessSection: 'overview',
      adminSection: 'overview',
    }
  }
  if (pathname === '/design-system') {
    return {
      route: '/design-system',
      businessSection: 'overview',
      adminSection: 'overview',
    }
  }
  return { route: '/', businessSection: 'overview', adminSection: 'overview' }
}

const DESIGN_SYSTEM_NAV_GROUPS: SidebarNavGroup[] = [
  {
    title: 'Design System',
    items: [
      { id: 'overview', label: 'Overview', icon: <LayoutGrid className="h-4 w-4" /> },
      { id: 'buttons', label: 'Buttons & Badges', icon: <Sparkles className="h-4 w-4" /> },
      { id: 'forms', label: 'Form Controls', icon: <FormInput className="h-4 w-4" /> },
      { id: 'feedback', label: 'Overlays & Feedback', icon: <Bell className="h-4 w-4" /> },
      { id: 'data', label: 'Data & Grid', icon: <Table2 className="h-4 w-4" />, badge: 14 },
    ],
  },
  {
    title: 'Future Modules',
    items: [
      {
        id: 'planned-booking',
        label: 'Bookings (Planned)',
        icon: <Component className="h-4 w-4" />,
        disabled: true,
      },
    ],
  },
]

function AppRouter() {
  const { user, isAuthenticated, isLoading } = useAuth()
  const [locationState, setLocationState] = useState(() =>
    getRouteFromPathname(window.location.pathname),
  )
  const [activeSection, setActiveSection] = useState<ShowcaseSection>('overview')

  useEffect(() => {
    const handlePopState = () => {
      setLocationState(getRouteFromPathname(window.location.pathname))
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigate = useCallback((path: string) => {
    const [pathnamePart] = path.split('?')
    const nextState = getRouteFromPathname(pathnamePart)
    const targetUrl = path === '/get-started' ? '/register' : path
    if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
      window.history.pushState({}, '', targetUrl)
    }
    setLocationState(nextState)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const shouldRedirectToDashboard =
    !isLoading &&
    isAuthenticated &&
    user !== null &&
    (locationState.route === '/login' || locationState.route === '/register')

  const activeRoute: AppRoute =
    shouldRedirectToDashboard && user
      ? (ROLE_DASHBOARD_ROUTES[user.role] as AppRoute)
      : locationState.route

  useEffect(() => {
    if (shouldRedirectToDashboard && user) {
      const targetPath = ROLE_DASHBOARD_ROUTES[user.role]
      if (window.location.pathname !== targetPath) {
        window.history.replaceState({}, '', targetPath)
      }
    }
  }, [shouldRedirectToDashboard, user])

  const handleNavigateAuth = useCallback(
    (authRoute: 'login' | 'get-started') => {
      navigate(authRoute === 'login' ? '/login' : '/register')
    },
    [navigate],
  )

  return (
    <ToastProvider>
      {activeRoute === '/' && (
        <LandingPage
          onNavigateAuth={handleNavigateAuth}
          onOpenDesignSystem={() => navigate('/design-system')}
        />
      )}

      {activeRoute === '/login' && <LoginPage onNavigate={navigate} />}
      {activeRoute === '/register' && <RegisterPage onNavigate={navigate} />}
      {activeRoute === '/forgot-password' && <ForgotPasswordPage onNavigate={navigate} />}
      {activeRoute === '/reset-password' && <ResetPasswordPage onNavigate={navigate} />}
      {activeRoute === '/staff-invite' && <StaffInviteAcceptPage onNavigate={navigate} />}

      {activeRoute === '/dashboard/business' && (
        <ProtectedRoute
          allowedRoles={[USER_ROLES.BUSINESS_OWNER]}
          onNavigate={navigate}
        >
          <BusinessDashboardPage
            section={locationState.businessSection}
            staffId={locationState.staffId}
            onNavigate={navigate}
          />
        </ProtectedRoute>
      )}

      {activeRoute === '/dashboard/customer' && (
        <ProtectedRoute
          allowedRoles={[USER_ROLES.CUSTOMER]}
          onNavigate={navigate}
        >
          <CustomerDashboardPage onNavigate={navigate} />
        </ProtectedRoute>
      )}

      {activeRoute === '/dashboard/admin' && (
        <ProtectedRoute
          allowedRoles={[USER_ROLES.PLATFORM_ADMIN]}
          onNavigate={navigate}
        >
          <AdminDashboardPage
            section={locationState.adminSection}
            onNavigate={navigate}
          />
        </ProtectedRoute>
      )}

      {activeRoute === '/design-system' && (
        <AppShell
          navGroups={DESIGN_SYSTEM_NAV_GROUPS}
          activeNavId={activeSection}
          onSelectNav={(id) => {
            if (
              id === 'overview' ||
              id === 'buttons' ||
              id === 'forms' ||
              id === 'feedback' ||
              id === 'data'
            ) {
              setActiveSection(id)
            }
          }}
          brandName="BookEase"
          brandSubtitle="Design System"
          topBarLeft={
            <div className="flex items-center gap-2.5">
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
                onClick={() => navigate('/')}
              >
                Landing Page
              </Button>
              <Badge variant="secondary" size="sm" className="hidden sm:inline-flex">
                Step 02
              </Badge>
            </div>
          }
          sidebarFooter={
            <div className="rounded-lg border border-border bg-surface-subtle/60 px-3 py-2">
              <p className="text-xs font-medium text-foreground">Preview Mode</p>
              <p className="mt-0.5 text-[11px] text-text-secondary">
                Light &amp; Dark themes persisted locally.
              </p>
            </div>
          }
        >
          <DesignSystemPage
            activeSection={activeSection}
            onNavigate={setActiveSection}
          />
        </AppShell>
      )}
    </ToastProvider>
  )
}

export default function App() {
  return <AppRouter />
}
