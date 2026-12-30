import {
  AlertCircle,
  Bell,
  CalendarCheck2,
  CalendarPlus,
  Clock,
  Eye,
  Home,
  LogOut,
  RefreshCw,
  Settings,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { BookingWizard } from '../components/booking/BookingWizard.tsx'
import { NotificationBell } from '../components/notifications/NotificationBell.tsx'
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  LoadingBlock,
  Modal,
  Pagination,
  Tabs,
} from '../components/common/index.ts'
import {
  AppShell,
  PageContainer,
  PageHeader,
  type SidebarNavGroup,
} from '../components/layout/index.ts'
import { useAuth } from '../hooks/useAuth.ts'
import { useToast } from '../hooks/useToast.ts'
import { ApiClientError } from '../services/api.ts'
import {
  cancelBooking,
  getBookingAvailability,
  getMyBookings,
  rescheduleBooking,
} from '../services/bookingApi.ts'
import type { AvailabilitySlot, BookingRecord } from '../types/booking.ts'
import { APPOINTMENT_STATUS_META } from '../types/dashboard.ts'
import { NotificationPreferencesPage } from './NotificationPreferencesPage.tsx'
import { NotificationsPage } from './NotificationsPage.tsx'

export interface CustomerDashboardPageProps {
  onNavigate: (path: string) => void
}

type CustomerNav = 'bookings' | 'book' | 'notifications' | 'settings'

function formatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function CustomerDashboardPage({ onNavigate }: CustomerDashboardPageProps) {
  const { user, logout } = useAuth()
  const { addToast } = useToast()

  const [nav, setNav] = useState<CustomerNav>('bookings')
  const [scope, setScope] = useState<'upcoming' | 'past'>('upcoming')
  const [bookings, setBookings] = useState<BookingRecord[]>([])
  const [page, setPage] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const [viewing, setViewing] = useState<BookingRecord | null>(null)
  const [cancelling, setCancelling] = useState<BookingRecord | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelBusy, setCancelBusy] = useState(false)

  const [rescheduling, setRescheduling] = useState<BookingRecord | null>(null)
  const [newDate, setNewDate] = useState('')
  const [rescheduleSlots, setRescheduleSlots] = useState<AvailabilitySlot[]>([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [newStartTime, setNewStartTime] = useState('')
  const [rescheduleBusy, setRescheduleBusy] = useState(false)

  const reload = useCallback(() => setRefreshTick((t) => t + 1), [])

  useEffect(() => {
    let mounted = true
    getMyBookings({ scope, page, limit: 8 })
      .then((res) => {
        if (!mounted) return
        setBookings(res.data.bookings)
        setTotalItems(res.data.pagination.totalItems)
        setTotalPages(res.data.pagination.totalPages)
        setError(null)
      })
      .catch((err: unknown) => {
        if (mounted) {
          setError(
            err instanceof ApiClientError ? err.message : 'Failed to load bookings.',
          )
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [scope, page, refreshTick])

  useEffect(() => {
    if (!rescheduling || !newDate) return
    let mounted = true
    getBookingAvailability({
      businessId: rescheduling.businessId,
      serviceId: rescheduling.serviceId,
      staffId: rescheduling.staffId,
      date: newDate,
      excludeAppointmentId: rescheduling.id,
    })
      .then((res) => {
        if (mounted) setRescheduleSlots(res.data.slots)
      })
      .catch(() => {
        if (mounted) setRescheduleSlots([])
      })
      .finally(() => {
        if (mounted) setSlotsLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [rescheduling, newDate])

  const handleConfirmCancel = async () => {
    if (!cancelling) return
    setCancelBusy(true)
    try {
      await cancelBooking(cancelling.id, cancelReason)
      addToast({ variant: 'info', title: 'Appointment cancelled' })
      setCancelling(null)
      setCancelReason('')
      reload()
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Cancellation failed',
        description:
          err instanceof ApiClientError ? err.message : 'Unable to cancel.',
      })
    } finally {
      setCancelBusy(false)
    }
  }

  const handleConfirmReschedule = async () => {
    if (!rescheduling || !newDate || !newStartTime) return
    setRescheduleBusy(true)
    try {
      await rescheduleBooking(rescheduling.id, {
        appointmentDate: newDate,
        startTime: newStartTime,
      })
      addToast({
        variant: 'success',
        title: 'Appointment rescheduled',
        description: `Moved to ${newDate} at ${newStartTime}.`,
      })
      setRescheduling(null)
      reload()
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Reschedule failed',
        description:
          err instanceof ApiClientError ? err.message : 'Unable to reschedule.',
      })
    } finally {
      setRescheduleBusy(false)
    }
  }

  const navGroups: SidebarNavGroup[] = [
    {
      title: 'Customer Portal',
      items: [
        {
          id: 'bookings',
          label: 'My Appointments',
          icon: <CalendarCheck2 className="h-4 w-4" />,
        },
        {
          id: 'book',
          label: 'Book Appointment',
          icon: <CalendarPlus className="h-4 w-4" />,
        },
        {
          id: 'notifications',
          label: 'Notifications',
          icon: <Bell className="h-4 w-4" />,
        },
        {
          id: 'settings',
          label: 'Notification Settings',
          icon: <Settings className="h-4 w-4" />,
        },
        { id: 'home', label: 'Public Landing Page', icon: <Home className="h-4 w-4" /> },
      ],
    },
  ]

  return (
    <AppShell
      navGroups={navGroups}
      activeNavId={nav}
      onSelectNav={(id) => {
        if (id === 'home') {
          onNavigate('/')
          return
        }
        if (
          id === 'bookings' ||
          id === 'book' ||
          id === 'notifications' ||
          id === 'settings'
        ) {
          setNav(id)
        }
      }}
      brandName="BookEase"
      brandSubtitle="Customer Portal"
      topBarLeft={
        <span className="truncate text-sm font-semibold text-foreground">
          Welcome, {user?.fullName ?? 'Customer'}
        </span>
      }
      topBarRight={
        <div className="flex items-center gap-2">
          <NotificationBell
            onViewAll={() => setNav('notifications')}
            onNavigateEntity={() => setNav('bookings')}
          />
          <Button
            variant="outline"
            size="sm"
            leftIcon={<LogOut className="h-3.5 w-3.5" />}
            onClick={() => {
              void logout().then(() => onNavigate('/login'))
            }}
          >
            Log Out
          </Button>
        </div>
      }
    >
      <PageContainer>
        {nav === 'notifications' ? (
          <NotificationsPage onNavigateEntity={() => setNav('bookings')} />
        ) : nav === 'settings' ? (
          <NotificationPreferencesPage />
        ) : nav === 'book' ? (
          <>
            <PageHeader
              title="Book an Appointment"
              description="Follow the steps below to select a business, service, specialist, and open slot."
              actions={
                <Button variant="outline" onClick={() => setNav('bookings')}>
                  View My Appointments
                </Button>
              }
            />
            <BookingWizard
              onBooked={() => {
                reload()
              }}
            />
          </>
        ) : (
          <>
            <PageHeader
              title="My Appointments"
              description="View upcoming and past bookings, reschedule open slots, or cancel."
              actions={
                <Button
                  leftIcon={<CalendarPlus className="h-4 w-4" />}
                  onClick={() => setNav('book')}
                >
                  Book Appointment
                </Button>
              }
            />

            <Card>
              <CardContent className="space-y-4 p-5 sm:p-6">
                <Tabs
                  activeTab={scope}
                  onChange={(id) => {
                    setScope(id as 'upcoming' | 'past')
                    setPage(1)
                  }}
                  items={[
                    { id: 'upcoming', label: 'Upcoming Appointments' },
                    { id: 'past', label: 'Past Appointments' },
                  ]}
                />

                {loading ? (
                  <LoadingBlock title="Loading your appointments..." />
                ) : error ? (
                  <div
                    role="alert"
                    className="flex items-center justify-between rounded-xl border border-danger-border bg-danger-soft p-4 text-sm text-danger-text"
                  >
                    <span className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4" />
                      {error}
                    </span>
                    <Button variant="outline" size="sm" onClick={reload}>
                      Retry
                    </Button>
                  </div>
                ) : bookings.length === 0 ? (
                  <EmptyState
                    icon={<CalendarCheck2 className="h-6 w-6" />}
                    title={
                      scope === 'upcoming'
                        ? 'No upcoming appointments'
                        : 'No past appointments'
                    }
                    description="Book an appointment with any registered business on BookEase."
                    action={
                      <Button
                        leftIcon={<CalendarPlus className="h-4 w-4" />}
                        onClick={() => setNav('book')}
                      >
                        Book Appointment
                      </Button>
                    }
                  />
                ) : (
                  <>
                    <div className="divide-y divide-border rounded-xl border border-border">
                      {bookings.map((b) => {
                        const statusMeta = APPOINTMENT_STATUS_META[b.status]
                        const canModify =
                          b.status === 'pending' || b.status === 'confirmed'
                        return (
                          <div
                            key={b.id}
                            className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-semibold text-foreground">
                                  {b.serviceSnapshot.name}
                                </p>
                                <Badge variant={statusMeta.variant} size="sm" dot>
                                  {statusMeta.label}
                                </Badge>
                                <Badge
                                  variant={
                                    b.paymentStatus === 'paid'
                                      ? 'success'
                                      : b.paymentStatus === 'refunded'
                                        ? 'neutral'
                                        : 'warning'
                                  }
                                  size="sm"
                                >
                                  Payment:{' '}
                                  {b.paymentStatus === 'paid'
                                    ? 'Paid'
                                    : b.paymentStatus === 'refunded'
                                      ? 'Refunded'
                                      : 'Pending'}
                                </Badge>
                              </div>
                              <p className="text-xs text-text-secondary">
                                {b.businessSnapshot.businessName} · Staff:{' '}
                                {b.staffSnapshot.fullName}
                              </p>
                              <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
                                <Clock className="h-3.5 w-3.5" />
                                {b.appointmentDate} · {b.startTime}–{b.endTime} (
                                {b.timezone})
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                leftIcon={<Eye className="h-3.5 w-3.5" />}
                                onClick={() => setViewing(b)}
                              >
                                Details
                              </Button>
                              {canModify && (
                                <>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                                    onClick={() => {
                                      setSlotsLoading(true)
                                      setNewStartTime('')
                                      setRescheduling(b)
                                      setNewDate(b.appointmentDate)
                                    }}
                                  >
                                    Reschedule
                                  </Button>
                                  <Button
                                    variant="danger"
                                    size="sm"
                                    leftIcon={<XCircle className="h-3.5 w-3.5" />}
                                    onClick={() => setCancelling(b)}
                                  >
                                    Cancel
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    <Pagination
                      currentPage={page}
                      totalPages={totalPages}
                      totalItems={totalItems}
                      pageSize={8}
                      onPageChange={setPage}
                    />
                  </>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </PageContainer>

      {/* Details Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title="Appointment Details"
        footer={
          <Button variant="outline" onClick={() => setViewing(null)}>
            Close
          </Button>
        }
      >
        {viewing && (
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-text-muted">Business</dt>
              <dd className="font-medium text-foreground">
                {viewing.businessSnapshot.businessName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Service</dt>
              <dd className="font-medium text-foreground">
                {viewing.serviceSnapshot.name}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Staff</dt>
              <dd className="font-medium text-foreground">
                {viewing.staffSnapshot.fullName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Price</dt>
              <dd className="font-medium text-foreground">
                {formatPrice(
                  viewing.priceSnapshot.amount,
                  viewing.priceSnapshot.currency,
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Date &amp; Time</dt>
              <dd className="font-medium text-foreground">
                {viewing.appointmentDate} · {viewing.startTime}–{viewing.endTime}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Status</dt>
              <dd className="mt-0.5">
                <Badge
                  variant={APPOINTMENT_STATUS_META[viewing.status].variant}
                  size="sm"
                  dot
                >
                  {APPOINTMENT_STATUS_META[viewing.status].label}
                </Badge>
              </dd>
            </div>
            <div className="col-span-2 mt-2 rounded-xl border border-border bg-background/60 p-3.5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
                Payment Information
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-text-muted">Appointment ID</span>
                  <p className="font-mono font-medium text-foreground">
                    {viewing.id}
                  </p>
                </div>
                <div>
                  <span className="text-text-muted">Total Amount</span>
                  <p className="font-semibold text-foreground">
                    ₹{viewing.priceSnapshot.amount.toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <span className="text-text-muted">Payment Method</span>
                  <p className="font-medium text-foreground">
                    Manual (Cash / UPI / Bank Transfer)
                  </p>
                </div>
                <div>
                  <span className="text-text-muted">Payment Status</span>
                  <div className="mt-0.5">
                    <Badge
                      variant={
                        viewing.paymentStatus === 'paid'
                          ? 'success'
                          : viewing.paymentStatus === 'refunded'
                            ? 'neutral'
                            : 'warning'
                      }
                      size="sm"
                      dot
                    >
                      {viewing.paymentStatus === 'paid'
                        ? 'Paid'
                        : viewing.paymentStatus === 'refunded'
                          ? 'Refunded'
                          : 'Pending'}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          </dl>
        )}
      </Modal>

      {/* Cancel Modal */}
      <Modal
        open={Boolean(cancelling)}
        onClose={() => !cancelBusy && setCancelling(null)}
        size="sm"
        title="Cancel Appointment"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setCancelling(null)}
              disabled={cancelBusy}
            >
              Keep Appointment
            </Button>
            <Button
              variant="danger"
              loading={cancelBusy}
              onClick={() => void handleConfirmCancel()}
            >
              Confirm Cancellation
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-text-secondary">
            Cancel your booking for{' '}
            <strong className="text-foreground">
              {cancelling?.serviceSnapshot.name}
            </strong>{' '}
            on {cancelling?.appointmentDate} at {cancelling?.startTime}?
          </p>
          <Input
            label="Reason (optional)"
            placeholder="Let the business know why..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </div>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduling)}
        onClose={() => !rescheduleBusy && setRescheduling(null)}
        size="md"
        title="Reschedule Appointment"
        description={
          rescheduling
            ? `${rescheduling.serviceSnapshot.name} with ${rescheduling.staffSnapshot.fullName}`
            : undefined
        }
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setRescheduling(null)}
              disabled={rescheduleBusy}
            >
              Cancel
            </Button>
            <Button
              loading={rescheduleBusy}
              disabled={!newDate || !newStartTime}
              onClick={() => void handleConfirmReschedule()}
            >
              Save New Time
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="New Date"
            type="date"
            value={newDate}
            onChange={(e) => {
              setSlotsLoading(true)
              setNewStartTime('')
              setNewDate(e.target.value)
            }}
          />
          <div>
            <p className="mb-2 text-xs font-medium text-text-secondary">
              Available Time Slots
            </p>
            {slotsLoading ? (
              <LoadingBlock title="Checking availability..." />
            ) : rescheduleSlots.length === 0 ? (
              <p className="text-xs text-text-muted">
                No slots available on this date.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {rescheduleSlots.map((slot) => (
                  <button
                    key={slot.startTime}
                    type="button"
                    onClick={() => setNewStartTime(slot.startTime)}
                    className={`h-9 cursor-pointer rounded-lg border text-xs font-semibold ${
                      newStartTime === slot.startTime
                        ? 'border-primary bg-primary text-white'
                        : 'border-border bg-surface text-foreground hover:border-primary/45'
                    }`}
                  >
                    {slot.startTime}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>
    </AppShell>
  )
}
