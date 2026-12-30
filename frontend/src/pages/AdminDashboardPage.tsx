import {
  Activity,
  Building2,
  CalendarCheck2,
  CreditCard,
  Eye,
  Home,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Save,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  LoadingBlock,
  Modal,
  Pagination,
  SearchInput,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/common/index.ts'
import {
  AppShell,
  Grid,
  PageContainer,
  PageHeader,
  type SidebarNavGroup,
} from '../components/layout/index.ts'
import { NotificationBell } from '../components/notifications/NotificationBell.tsx'
import { useAuth } from '../hooks/useAuth.ts'
import { useToast } from '../hooks/useToast.ts'
import {
  getAdminBusinessDetails,
  getAdminDashboardAnalytics,
  getAdminDashboardStats,
  getAdminPaymentAnalytics,
  getAdminSettings,
  listAdminActivityLogs,
  listAdminAppointments,
  listAdminBusinesses,
  listAdminPayments,
  listAdminUsers,
  updateAdminBusinessStatus,
  updateAdminSettings,
  updateAdminUserStatus,
} from '../services/adminApi.ts'
import { ApiClientError } from '../services/api.ts'
import type {
  AdminActivityLogItem,
  AdminBusinessDetailsResponse,
  AdminBusinessItem,
  AdminDashboardAnalyticsResponse,
  AdminDashboardStatsResponse,
  AdminPaymentAnalyticsResponse,
  AdminPaymentRecord,
  AdminSection,
  AdminUserRecord,
  PlatformSettings,
} from '../types/admin.ts'
import { ROLE_LABELS } from '../types/auth.ts'
import type { BookingRecord } from '../types/booking.ts'
import { APPOINTMENT_STATUS_META } from '../types/dashboard.ts'
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_META } from '../types/payment.ts'

export interface AdminDashboardPageProps {
  section: AdminSection
  onNavigate: (path: string) => void
}

const ADMIN_SECTION_PATHS: Record<AdminSection, string> = {
  overview: '/dashboard/admin',
  users: '/dashboard/admin/users',
  businesses: '/dashboard/admin/businesses',
  appointments: '/dashboard/admin/appointments',
  payments: '/dashboard/admin/payments',
  activity: '/dashboard/admin/activity',
  settings: '/dashboard/admin/settings',
}

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function AdminDashboardPage({
  section,
  onNavigate,
}: AdminDashboardPageProps) {
  const { user, logout } = useAuth()
  const { addToast } = useToast()

  const [loading, setLoading] = useState(true)
  const [refreshTick, setRefreshTick] = useState(0)
  const reload = useCallback(() => setRefreshTick((t) => t + 1), [])

  // Overview state
  const [overviewStats, setOverviewStats] =
    useState<AdminDashboardStatsResponse | null>(null)
  const [analytics, setAnalytics] =
    useState<AdminDashboardAnalyticsResponse | null>(null)

  // Users state
  const [users, setUsers] = useState<AdminUserRecord[]>([])
  const [userSearch, setUserSearch] = useState('')
  const [userRoleFilter, setUserRoleFilter] = useState('all')
  const [userStatusFilter, setUserStatusFilter] = useState('all')
  const [userPage, setUserPage] = useState(1)
  const [userTotalPages, setUserTotalPages] = useState(1)
  const [userTotalItems, setUserTotalItems] = useState(0)
  const [viewingUser, setViewingUser] = useState<AdminUserRecord | null>(null)

  // Businesses state
  const [businesses, setBusinesses] = useState<AdminBusinessItem[]>([])
  const [bizSearch, setBizSearch] = useState('')
  const [bizStatusFilter, setBizStatusFilter] = useState('all')
  const [bizPage, setBizPage] = useState(1)
  const [bizTotalPages, setBizTotalPages] = useState(1)
  const [bizTotalItems, setBizTotalItems] = useState(0)
  const [bizDetails, setBizDetails] =
    useState<AdminBusinessDetailsResponse | null>(null)
  const [bizActionTarget, setBizActionTarget] = useState<{
    biz: AdminBusinessItem
    nextStatus: 'active' | 'suspended' | 'inactive'
  } | null>(null)
  const [bizActionReason, setBizActionReason] = useState('')

  // Appointments state
  const [appointments, setAppointments] = useState<BookingRecord[]>([])
  const [apptSearch, setApptSearch] = useState('')
  const [apptStatusFilter, setApptStatusFilter] = useState('all')
  const [apptDateFilter, setApptDateFilter] = useState('')
  const [apptPage, setApptPage] = useState(1)
  const [apptTotalPages, setApptTotalPages] = useState(1)
  const [apptTotalItems, setApptTotalItems] = useState(0)

  // Payments state
  const [payments, setPayments] = useState<AdminPaymentRecord[]>([])
  const [paymentAnalytics, setPaymentAnalytics] =
    useState<AdminPaymentAnalyticsResponse | null>(null)
  const [payPage, setPayPage] = useState(1)
  const [payTotalPages, setPayTotalPages] = useState(1)
  const [payTotalItems, setPayTotalItems] = useState(0)

  // Activity Logs state
  const [logs, setLogs] = useState<AdminActivityLogItem[]>([])
  const [logPage, setLogPage] = useState(1)
  const [logTotalPages, setLogTotalPages] = useState(1)
  const [logTotalItems, setLogTotalItems] = useState(0)

  // Settings state
  const [settings, setSettings] = useState<PlatformSettings | null>(null)
  const [savingSettings, setSavingSettings] = useState(false)

  useEffect(() => {
    let mounted = true

    const run = async () => {
      try {
        if (section === 'overview') {
          const [sRes, aRes] = await Promise.all([
            getAdminDashboardStats(),
            getAdminDashboardAnalytics(),
          ])
          if (!mounted) return
          setOverviewStats(sRes.data)
          setAnalytics(aRes.data)
        } else if (section === 'users') {
          const res = await listAdminUsers({
            search: userSearch,
            role: userRoleFilter,
            status: userStatusFilter,
            page: userPage,
            limit: 10,
          })
          if (!mounted) return
          setUsers(res.data.users)
          setUserTotalPages(res.data.pagination.totalPages)
          setUserTotalItems(res.data.pagination.totalItems)
        } else if (section === 'businesses') {
          const res = await listAdminBusinesses({
            search: bizSearch,
            status: bizStatusFilter,
            page: bizPage,
            limit: 10,
          })
          if (!mounted) return
          setBusinesses(res.data.businesses)
          setBizTotalPages(res.data.pagination.totalPages)
          setBizTotalItems(res.data.pagination.totalItems)
        } else if (section === 'appointments') {
          const res = await listAdminAppointments({
            search: apptSearch,
            status: apptStatusFilter,
            date: apptDateFilter,
            page: apptPage,
            limit: 10,
          })
          if (!mounted) return
          setAppointments(res.data.appointments)
          setApptTotalPages(res.data.pagination.totalPages)
          setApptTotalItems(res.data.pagination.totalItems)
        } else if (section === 'payments') {
          const [pRes, paRes] = await Promise.all([
            listAdminPayments({ page: payPage, limit: 10 }),
            getAdminPaymentAnalytics(),
          ])
          if (!mounted) return
          setPayments(pRes.data.payments)
          setPayTotalPages(pRes.data.pagination.totalPages)
          setPayTotalItems(pRes.data.pagination.totalItems)
          setPaymentAnalytics(paRes.data)
        } else if (section === 'activity') {
          const res = await listAdminActivityLogs({ page: logPage, limit: 15 })
          if (!mounted) return
          setLogs(res.data.logs)
          setLogTotalPages(res.data.pagination.totalPages)
          setLogTotalItems(res.data.pagination.totalItems)
        } else if (section === 'settings') {
          const res = await getAdminSettings()
          if (!mounted) return
          setSettings(res.data.settings)
        }
      } catch (err) {
        if (mounted) {
          addToast({
            variant: 'danger',
            title: 'Admin request failed',
            description:
              err instanceof ApiClientError
                ? err.message
                : 'Unable to load data.',
          })
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void run()
    return () => {
      mounted = false
    }
  }, [
    section,
    refreshTick,
    userSearch,
    userRoleFilter,
    userStatusFilter,
    userPage,
    bizSearch,
    bizStatusFilter,
    bizPage,
    apptSearch,
    apptStatusFilter,
    apptDateFilter,
    apptPage,
    payPage,
    logPage,
    addToast,
  ])

  const navGroups: SidebarNavGroup[] = useMemo(
    () => [
      {
        title: 'Platform Admin',
        items: [
          { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
          { id: 'users', label: 'Users', icon: <Users className="h-4 w-4" /> },
          { id: 'businesses', label: 'Businesses', icon: <Building2 className="h-4 w-4" /> },
          { id: 'appointments', label: 'Appointments', icon: <CalendarCheck2 className="h-4 w-4" /> },
          { id: 'payments', label: 'Payments & Revenue', icon: <CreditCard className="h-4 w-4" /> },
          { id: 'activity', label: 'Activity Logs', icon: <Activity className="h-4 w-4" /> },
          { id: 'settings', label: 'Platform Settings', icon: <Settings className="h-4 w-4" /> },
        ],
      },
      {
        title: 'Session',
        items: [
          { id: 'home', label: 'Public Landing Page', icon: <Home className="h-4 w-4" /> },
          { id: 'logout', label: 'Logout', icon: <LogOut className="h-4 w-4" /> },
        ],
      },
    ],
    [],
  )

  const handleToggleUser = async (target: AdminUserRecord) => {
    try {
      await updateAdminUserStatus(target.id, { isActive: !target.isActive })
      addToast({
        variant: 'success',
        title: `User ${!target.isActive ? 'activated' : 'suspended'}`,
      })
      reload()
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Action failed',
        description:
          err instanceof ApiClientError ? err.message : 'Unable to update user.',
      })
    }
  }

  const handleConfirmBizAction = async () => {
    if (!bizActionTarget) return
    try {
      await updateAdminBusinessStatus(bizActionTarget.biz.id, {
        businessStatus: bizActionTarget.nextStatus,
        reason: bizActionReason.trim(),
      })
      addToast({
        variant: 'success',
        title: `Business marked ${bizActionTarget.nextStatus}`,
      })
      setBizActionTarget(null)
      setBizActionReason('')
      reload()
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Update failed',
        description:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to update business.',
      })
    }
  }

  const handleSaveSettings = async () => {
    if (!settings) return
    setSavingSettings(true)
    try {
      const res = await updateAdminSettings({
        platformName: settings.platformName,
        supportEmail: settings.supportEmail,
        supportPhone: settings.supportPhone,
        defaultTimezone: settings.defaultTimezone,
        maintenanceMode: settings.maintenanceMode,
        platformNotificationsEnabled: settings.platformNotificationsEnabled,
      })
      setSettings(res.data.settings)
      addToast({ variant: 'success', title: 'Platform settings saved' })
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Save failed',
        description:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to save settings.',
      })
    } finally {
      setSavingSettings(false)
    }
  }

  return (
    <AppShell
      navGroups={navGroups}
      activeNavId={section}
      onSelectNav={(id) => {
        if (id === 'logout') {
          void logout().then(() => onNavigate('/login'))
          return
        }
        if (id === 'home') {
          onNavigate('/')
          return
        }
        if (id in ADMIN_SECTION_PATHS) {
          setLoading(true)
          onNavigate(ADMIN_SECTION_PATHS[id as AdminSection])
        }
      }}
      brandName="BookEase"
      brandSubtitle="Platform Admin"
      topBarLeft={
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">
            Platform Administration
          </span>
          <Badge variant="secondary" size="sm" className="hidden sm:inline-flex">
            {user?.fullName ?? 'Admin'}
          </Badge>
        </div>
      }
      topBarRight={
        <NotificationBell onViewAll={() => onNavigate('/dashboard/admin/activity')} />
      }
    >
      <PageContainer>
        {loading ? (
          <LoadingBlock title="Loading admin workspace..." />
        ) : (
          <>
            {section === 'overview' && overviewStats && (
              <div className="space-y-6">
                <PageHeader
                  title="Platform Overview"
                  description="Live database metrics across all users, businesses, appointments, and verified payments."
                  badge={
                    <Badge variant="secondary" dot>
                      Platform Admin
                    </Badge>
                  }
                />

                <Grid cols={4} gap="md">
                  {[
                    {
                      label: 'Total Users',
                      value: overviewStats.stats.totalUsers,
                      icon: Users,
                    },
                    {
                      label: 'Business Owners',
                      value: overviewStats.stats.totalBusinessOwners,
                      icon: ShieldCheck,
                    },
                    {
                      label: 'Customers',
                      value: overviewStats.stats.totalCustomers,
                      icon: UserPlus,
                    },
                    {
                      label: 'Active Businesses',
                      value: `${overviewStats.stats.activeBusinesses} / ${overviewStats.stats.totalBusinesses}`,
                      icon: Building2,
                    },
                    {
                      label: 'Total Appointments',
                      value: overviewStats.stats.totalAppointments,
                      icon: CalendarCheck2,
                    },
                    {
                      label: 'Gross Payment Volume',
                      value: formatInr(overviewStats.stats.grossPaymentVolume),
                      icon: IndianRupee,
                    },
                    {
                      label: 'New Registrations (30d)',
                      value: overviewStats.stats.newRegistrations,
                      icon: UserPlus,
                    },
                    {
                      label: 'BookEase Commission',
                      value: overviewStats.stats.platformCommissionConfigured
                        ? formatInr(overviewStats.stats.platformRevenue)
                        : 'Not Configured',
                      icon: CreditCard,
                    },
                  ].map(({ label, value, icon: Icon }) => (
                    <Card key={label}>
                      <CardContent className="flex items-center justify-between p-5">
                        <div>
                          <p className="text-xs font-medium text-text-secondary">
                            {label}
                          </p>
                          <p className="mt-1.5 text-xl font-bold text-foreground tabular-nums">
                            {value}
                          </p>
                        </div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                          <Icon className="h-5 w-5" />
                        </span>
                      </CardContent>
                    </Card>
                  ))}
                </Grid>

                {analytics && (
                  <Grid cols={2} gap="md">
                    <Card>
                      <CardHeader>
                        <CardTitle>User &amp; Appointment Trends</CardTitle>
                        <CardDescription>Last 6 months from MongoDB</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="h-60 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={analytics.userGrowth}>
                              <CartesianGrid strokeDasharray="3 3" stroke="var(--be-border)" vertical={false} />
                              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                              <YAxis tick={{ fontSize: 12 }} />
                              <Tooltip />
                              <Area
                                type="monotone"
                                dataKey="value"
                                name="Users"
                                stroke="#4F46E5"
                                fill="#4F46E5"
                                fillOpacity={0.2}
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Gross Payment Volume</CardTitle>
                        <CardDescription>Verified paid transactions (INR)</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="h-60 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={analytics.revenueOverview}>
                              <CartesianGrid strokeDasharray="3 3" stroke="var(--be-border)" vertical={false} />
                              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                              <YAxis tick={{ fontSize: 12 }} />
                              <Tooltip />
                              <Bar
                                dataKey="value"
                                name="Volume"
                                fill="#7C3AED"
                                radius={[6, 6, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>
                  </Grid>
                )}

                <Grid cols={2} gap="md">
                  <Card>
                    <CardHeader>
                      <CardTitle>Recent Registrations</CardTitle>
                    </CardHeader>
                    <CardContent className="divide-y divide-border text-sm">
                      {overviewStats.recentRegistrations.map((u) => (
                        <div key={u.id} className="flex items-center justify-between py-2.5">
                          <div>
                            <p className="font-medium text-foreground">{u.fullName}</p>
                            <p className="text-xs text-text-secondary">{u.email}</p>
                          </div>
                          <Badge variant="neutral" size="sm">
                            {ROLE_LABELS[u.role]}
                          </Badge>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Recent Admin Activity</CardTitle>
                    </CardHeader>
                    <CardContent className="divide-y divide-border text-sm">
                      {overviewStats.recentActivities.length === 0 ? (
                        <p className="py-4 text-xs text-text-secondary">
                          No admin actions logged yet.
                        </p>
                      ) : (
                        overviewStats.recentActivities.map((l) => (
                          <div key={l.id} className="flex items-center justify-between py-2.5">
                            <div>
                              <p className="font-medium text-foreground">{l.action}</p>
                              <p className="text-xs text-text-secondary">
                                {l.adminEmail} · {l.targetType}
                              </p>
                            </div>
                            <span className="text-xs text-text-muted">
                              {new Date(l.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              </div>
            )}

            {section === 'users' && (
              <div className="space-y-6">
                <PageHeader
                  title="User Management"
                  description="View all registered users, inspect profiles, and activate or suspend accounts."
                />
                <Card>
                  <CardContent className="space-y-4 p-5 sm:p-6">
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <SearchInput
                        value={userSearch}
                        onChange={(e) => {
                          setUserSearch(e.target.value)
                          setUserPage(1)
                        }}
                        onClear={() => setUserSearch('')}
                        placeholder="Search name or email..."
                      />
                      <Select
                        aria-label="Filter by role"
                        value={userRoleFilter}
                        onChange={(e) => {
                          setUserRoleFilter(e.target.value)
                          setUserPage(1)
                        }}
                        options={[
                          { value: 'all', label: 'All roles' },
                          { value: 'business_owner', label: 'Business Owner' },
                          { value: 'customer', label: 'Customer' },
                          { value: 'platform_admin', label: 'Platform Admin' },
                        ]}
                      />
                      <Select
                        aria-label="Filter by status"
                        value={userStatusFilter}
                        onChange={(e) => {
                          setUserStatusFilter(e.target.value)
                          setUserPage(1)
                        }}
                        options={[
                          { value: 'all', label: 'All statuses' },
                          { value: 'active', label: 'Active' },
                          { value: 'suspended', label: 'Suspended' },
                        ]}
                      />
                    </div>

                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead>Role</TableHead>
                          <TableHead>Business</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {users.map((u) => (
                          <TableRow key={u.id}>
                            <TableCell>
                              <p className="font-medium text-foreground">{u.fullName}</p>
                              <p className="text-xs text-text-secondary">{u.email}</p>
                            </TableCell>
                            <TableCell>
                              <Badge variant="neutral" size="sm">
                                {ROLE_LABELS[u.role]}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-text-secondary">
                              {u.businessName || '—'}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={u.isActive ? 'success' : 'danger'}
                                size="sm"
                                dot
                              >
                                {u.isActive ? 'Active' : 'Suspended'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-text-secondary">
                              {new Date(u.createdAt).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="text-right space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setViewingUser(u)}
                              >
                                Details
                              </Button>
                              {u.id !== user?.id && (
                                <Button
                                  variant={u.isActive ? 'danger' : 'primary'}
                                  size="sm"
                                  onClick={() => void handleToggleUser(u)}
                                >
                                  {u.isActive ? 'Suspend' : 'Activate'}
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>

                    <Pagination
                      currentPage={userPage}
                      totalPages={userTotalPages}
                      totalItems={userTotalItems}
                      pageSize={10}
                      onPageChange={setUserPage}
                    />
                  </CardContent>
                </Card>
              </div>
            )}

            {section === 'businesses' && (
              <div className="space-y-6">
                <PageHeader
                  title="Business Management"
                  description="Monitor registered businesses, inspect services/staff, and manage workspace status."
                />
                <Card>
                  <CardContent className="space-y-4 p-5 sm:p-6">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <SearchInput
                        value={bizSearch}
                        onChange={(e) => {
                          setBizSearch(e.target.value)
                          setBizPage(1)
                        }}
                        onClear={() => setBizSearch('')}
                        placeholder="Search business or owner..."
                      />
                      <Select
                        aria-label="Filter by business status"
                        value={bizStatusFilter}
                        onChange={(e) => {
                          setBizStatusFilter(e.target.value)
                          setBizPage(1)
                        }}
                        options={[
                          { value: 'all', label: 'All statuses' },
                          { value: 'active', label: 'Active' },
                          { value: 'suspended', label: 'Suspended' },
                          { value: 'inactive', label: 'Inactive' },
                        ]}
                      />
                    </div>

                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Business</TableHead>
                          <TableHead>Owner</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {businesses.map((b) => (
                          <TableRow key={b.id}>
                            <TableCell>
                              <p className="font-medium text-foreground">
                                {b.businessName}
                              </p>
                              <p className="text-xs text-text-secondary">
                                {b.businessType}
                              </p>
                            </TableCell>
                            <TableCell>
                              <p className="text-foreground">{b.ownerName}</p>
                              <p className="text-xs text-text-secondary">{b.ownerEmail}</p>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  b.businessStatus === 'active'
                                    ? 'success'
                                    : b.businessStatus === 'suspended'
                                      ? 'danger'
                                      : 'neutral'
                                }
                                size="sm"
                                dot
                              >
                                {b.businessStatus}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                leftIcon={<Eye className="h-3.5 w-3.5" />}
                                onClick={() =>
                                  void getAdminBusinessDetails(b.id).then((r) =>
                                    setBizDetails(r.data),
                                  )
                                }
                              >
                                Inspect
                              </Button>
                              {b.businessStatus !== 'suspended' ? (
                                <Button
                                  variant="danger"
                                  size="sm"
                                  onClick={() =>
                                    setBizActionTarget({
                                      biz: b,
                                      nextStatus: 'suspended',
                                    })
                                  }
                                >
                                  Suspend
                                </Button>
                              ) : (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() =>
                                    setBizActionTarget({
                                      biz: b,
                                      nextStatus: 'active',
                                    })
                                  }
                                >
                                  Activate
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>

                    <Pagination
                      currentPage={bizPage}
                      totalPages={bizTotalPages}
                      totalItems={bizTotalItems}
                      pageSize={10}
                      onPageChange={setBizPage}
                    />
                  </CardContent>
                </Card>
              </div>
            )}

            {section === 'appointments' && (
              <div className="space-y-6">
                <PageHeader
                  title="Platform Appointments"
                  description="Read-only platform-wide appointment visibility preserving historical records."
                />
                <Card>
                  <CardContent className="space-y-4 p-5 sm:p-6">
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <SearchInput
                        value={apptSearch}
                        onChange={(e) => {
                          setApptSearch(e.target.value)
                          setApptPage(1)
                        }}
                        onClear={() => setApptSearch('')}
                        placeholder="Search ID, customer, business..."
                      />
                      <Select
                        aria-label="Filter by status"
                        value={apptStatusFilter}
                        onChange={(e) => {
                          setApptStatusFilter(e.target.value)
                          setApptPage(1)
                        }}
                        options={[
                          { value: 'all', label: 'All statuses' },
                          { value: 'pending', label: 'Pending' },
                          { value: 'confirmed', label: 'Confirmed' },
                          { value: 'completed', label: 'Completed' },
                          { value: 'cancelled', label: 'Cancelled' },
                        ]}
                      />
                      <Input
                        aria-label="Filter by date"
                        type="date"
                        value={apptDateFilter}
                        onChange={(e) => {
                          setApptDateFilter(e.target.value)
                          setApptPage(1)
                        }}
                      />
                    </div>

                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Business</TableHead>
                          <TableHead>Customer</TableHead>
                          <TableHead>Service</TableHead>
                          <TableHead>Date &amp; Time</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {appointments.map((a) => (
                          <TableRow key={a.id}>
                            <TableCell className="font-medium text-foreground">
                              {a.businessSnapshot.businessName}
                            </TableCell>
                            <TableCell className="text-text-secondary">
                              {a.customerDetails.fullName}
                            </TableCell>
                            <TableCell className="text-text-secondary">
                              {a.serviceSnapshot.name}
                            </TableCell>
                            <TableCell className="text-text-secondary">
                              {a.appointmentDate} · {a.startTime}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={APPOINTMENT_STATUS_META[a.status].variant}
                                size="sm"
                                dot
                              >
                                {APPOINTMENT_STATUS_META[a.status].label}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>

                    <Pagination
                      currentPage={apptPage}
                      totalPages={apptTotalPages}
                      totalItems={apptTotalItems}
                      pageSize={10}
                      onPageChange={setApptPage}
                    />
                  </CardContent>
                </Card>
              </div>
            )}

            {section === 'payments' && paymentAnalytics && (
              <div className="space-y-6">
                <PageHeader
                  title="Platform Revenue & Payments"
                  description="Gross payment volume processed across businesses vs BookEase platform revenue."
                />

                {!paymentAnalytics.platformCommissionConfigured && (
                  <div className="rounded-xl border border-warning-border bg-warning-soft px-4 py-3 text-xs text-warning-text">
                    <strong>Platform Commission / Subscriptions Not Configured:</strong>{' '}
                    Gross payment volume below reflects business-owner transactions.
                    BookEase platform revenue is ₹0 until subscription or commission
                    billing is implemented.
                  </div>
                )}

                <Grid cols={4} gap="md">
                  {[
                    {
                      label: 'Gross Payment Volume',
                      value: formatInr(paymentAnalytics.grossPaymentVolume),
                    },
                    {
                      label: 'Successful Payments',
                      value: String(paymentAnalytics.successfulCount),
                    },
                    {
                      label: 'Pending / Failed',
                      value: `${paymentAnalytics.pendingCount} / ${paymentAnalytics.failedCount}`,
                    },
                    {
                      label: 'Refund Totals',
                      value: formatInr(paymentAnalytics.refundVolume),
                    },
                  ].map((item) => (
                    <Card key={item.label}>
                      <CardContent className="p-5">
                        <p className="text-xs text-text-secondary">{item.label}</p>
                        <p className="mt-1.5 text-xl font-bold text-foreground">
                          {item.value}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </Grid>

                <Card>
                  <CardContent className="space-y-4 p-5 sm:p-6">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>TXN ID</TableHead>
                          <TableHead>Customer</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Method</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {payments.map((p) => (
                          <TableRow key={p.id}>
                            <TableCell className="font-mono text-xs">
                              {p.transactionId}
                            </TableCell>
                            <TableCell>{p.customerSnapshot.fullName}</TableCell>
                            <TableCell className="font-semibold">
                              {formatInr(p.amount)}
                            </TableCell>
                            <TableCell>
                              {PAYMENT_METHOD_LABELS[p.paymentMethod]}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  PAYMENT_STATUS_META[p.paymentStatus].variant
                                }
                                size="sm"
                                dot
                              >
                                {PAYMENT_STATUS_META[p.paymentStatus].label}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>

                    <Pagination
                      currentPage={payPage}
                      totalPages={payTotalPages}
                      totalItems={payTotalItems}
                      pageSize={10}
                      onPageChange={setPayPage}
                    />
                  </CardContent>
                </Card>
              </div>
            )}

            {section === 'activity' && (
              <div className="space-y-6">
                <PageHeader
                  title="Admin Activity Logs"
                  description="Immutable audit trail of administrative actions."
                />
                <Card>
                  <CardContent className="space-y-4 p-5 sm:p-6">
                    {logs.length === 0 ? (
                      <EmptyState
                        icon={<Activity className="h-6 w-6" />}
                        title="No activity logs yet"
                        description="Administrative actions will be recorded here."
                      />
                    ) : (
                      <>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Action</TableHead>
                              <TableHead>Admin</TableHead>
                              <TableHead>Target</TableHead>
                              <TableHead>Reason</TableHead>
                              <TableHead>Timestamp</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {logs.map((l) => (
                              <TableRow key={l.id}>
                                <TableCell className="font-mono text-xs font-semibold">
                                  {l.action}
                                </TableCell>
                                <TableCell>{l.adminEmail}</TableCell>
                                <TableCell>
                                  {l.targetType} ({l.targetId.slice(-6)})
                                </TableCell>
                                <TableCell className="text-text-secondary">
                                  {l.reason || '—'}
                                </TableCell>
                                <TableCell className="text-text-secondary">
                                  {new Date(l.createdAt).toLocaleString()}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                        <Pagination
                          currentPage={logPage}
                          totalPages={logTotalPages}
                          totalItems={logTotalItems}
                          pageSize={15}
                          onPageChange={setLogPage}
                        />
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {section === 'settings' && settings && (
              <div className="space-y-6">
                <PageHeader
                  title="Platform Settings"
                  description="Configure platform branding, support details, default timezone, and maintenance mode."
                  actions={
                    <Button
                      leftIcon={<Save className="h-4 w-4" />}
                      loading={savingSettings}
                      onClick={() => void handleSaveSettings()}
                    >
                      Save Settings
                    </Button>
                  }
                />
                <Card>
                  <CardContent className="space-y-4 p-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label="Platform Name"
                        value={settings.platformName}
                        onChange={(e) =>
                          setSettings({ ...settings, platformName: e.target.value })
                        }
                      />
                      <Input
                        label="Default Timezone"
                        value={settings.defaultTimezone}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            defaultTimezone: e.target.value,
                          })
                        }
                      />
                      <Input
                        label="Support Email"
                        type="email"
                        value={settings.supportEmail}
                        onChange={(e) =>
                          setSettings({ ...settings, supportEmail: e.target.value })
                        }
                      />
                      <Input
                        label="Support Phone"
                        value={settings.supportPhone}
                        onChange={(e) =>
                          setSettings({ ...settings, supportPhone: e.target.value })
                        }
                      />
                    </div>
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                      <input
                        type="checkbox"
                        checked={settings.maintenanceMode}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            maintenanceMode: e.target.checked,
                          })
                        }
                        className="h-4 w-4 rounded border-border accent-primary"
                      />
                      <span>Enable Maintenance Mode</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                      <input
                        type="checkbox"
                        checked={settings.platformNotificationsEnabled}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            platformNotificationsEnabled: e.target.checked,
                          })
                        }
                        className="h-4 w-4 rounded border-border accent-primary"
                      />
                      <span>Enable Platform Notifications</span>
                    </label>
                  </CardContent>
                </Card>
              </div>
            )}
          </>
        )}
      </PageContainer>

      {/* User Details Modal */}
      <Modal
        open={Boolean(viewingUser)}
        onClose={() => setViewingUser(null)}
        title="User Details"
        footer={
          <Button variant="outline" onClick={() => setViewingUser(null)}>
            Close
          </Button>
        }
      >
        {viewingUser && (
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-text-muted">Full Name</dt>
              <dd className="font-semibold">{viewingUser.fullName}</dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Email</dt>
              <dd>{viewingUser.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Role</dt>
              <dd>{ROLE_LABELS[viewingUser.role]}</dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Created</dt>
              <dd>{new Date(viewingUser.createdAt).toLocaleString()}</dd>
            </div>
          </dl>
        )}
      </Modal>

      {/* Business Details Modal */}
      <Modal
        open={Boolean(bizDetails)}
        onClose={() => setBizDetails(null)}
        size="lg"
        title={bizDetails?.business.businessName ?? 'Business Details'}
        footer={
          <Button variant="outline" onClick={() => setBizDetails(null)}>
            Close
          </Button>
        }
      >
        {bizDetails && (
          <div className="space-y-4 text-sm">
            <p className="text-text-secondary">
              Owner: <strong>{bizDetails.business.ownerName}</strong> (
              {bizDetails.business.ownerEmail})
            </p>
            <p className="text-text-secondary">
              Services: {bizDetails.services.length} · Staff:{' '}
              {bizDetails.staff.length} · Total Appointments:{' '}
              {bizDetails.appointmentStats.total}
            </p>
          </div>
        )}
      </Modal>

      {/* Business Status Action Modal */}
      <Modal
        open={Boolean(bizActionTarget)}
        onClose={() => setBizActionTarget(null)}
        size="sm"
        title={`Confirm Business ${bizActionTarget?.nextStatus ?? ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setBizActionTarget(null)}>
              Cancel
            </Button>
            <Button
              variant={
                bizActionTarget?.nextStatus === 'suspended' ? 'danger' : 'primary'
              }
              onClick={() => void handleConfirmBizAction()}
            >
              Confirm
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-text-secondary">
            Set <strong>{bizActionTarget?.biz.businessName}</strong> to{' '}
            <strong>{bizActionTarget?.nextStatus}</strong>?
          </p>
          <Input
            label="Reason / Admin Note"
            placeholder="Optional review or suspension reason..."
            value={bizActionReason}
            onChange={(e) => setBizActionReason(e.target.value)}
          />
        </div>
      </Modal>
    </AppShell>
  )
}
