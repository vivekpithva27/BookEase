import {
  AlertCircle,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Eye,
  MoreHorizontal,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dropdown,
  EmptyState,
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
import { PageHeader } from '../components/layout/index.ts'
import { useToast } from '../hooks/useToast.ts'
import { ApiClientError } from '../services/api.ts'
import {
  listBusinessAppointments,
  updateBusinessAppointmentStatus,
} from '../services/bookingApi.ts'
import type { BookingRecord } from '../types/booking.ts'
import {
  APPOINTMENT_STATUS_META,
  type AppointmentStatus,
} from '../types/dashboard.ts'

export function BusinessAppointmentsPage() {
  const { addToast } = useToast()

  const [appointments, setAppointments] = useState<BookingRecord[]>([])
  const [search, setSearch] = useState('')
  const [scope, setScope] = useState<'all' | 'today' | 'upcoming'>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all')
  const [page, setPage] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)
  const [viewing, setViewing] = useState<BookingRecord | null>(null)

  const reload = useCallback(() => setRefreshTick((t) => t + 1), [])

  useEffect(() => {
    let mounted = true
    listBusinessAppointments({ search, scope, status: statusFilter, page, limit: 10 })
      .then((res) => {
        if (!mounted) return
        setAppointments(res.data.appointments)
        setTotalItems(res.data.pagination.totalItems)
        setTotalPages(res.data.pagination.totalPages)
        setError(null)
      })
      .catch((err: unknown) => {
        if (mounted) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'Failed to load appointments.',
          )
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [search, scope, statusFilter, page, refreshTick])

  const handleStatusChange = async (
    appt: BookingRecord,
    nextStatus: AppointmentStatus,
  ) => {
    try {
      await updateBusinessAppointmentStatus(appt.id, nextStatus)
      addToast({
        variant: 'success',
        title: `Status updated to ${APPOINTMENT_STATUS_META[nextStatus].label}`,
      })
      reload()
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Status update failed',
        description:
          err instanceof ApiClientError ? err.message : 'Unable to update status.',
      })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Appointments"
        description="Manage customer bookings, staff assignments, and appointment statuses."
      />

      <Card>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              onClear={() => {
                setSearch('')
                setPage(1)
              }}
              placeholder="Search customer, service, staff..."
              wrapperClassName="sm:max-w-xs"
            />
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Select
                aria-label="Filter by timeframe"
                value={scope}
                onChange={(e) => {
                  setScope(e.target.value as 'all' | 'today' | 'upcoming')
                  setPage(1)
                }}
                wrapperClassName="sm:w-36"
                options={[
                  { value: 'all', label: 'All dates' },
                  { value: 'today', label: 'Today' },
                  { value: 'upcoming', label: 'Upcoming' },
                ]}
              />
              <Select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'all' | AppointmentStatus)
                  setPage(1)
                }}
                wrapperClassName="sm:w-36"
                options={[
                  { value: 'all', label: 'All statuses' },
                  { value: 'pending', label: 'Pending' },
                  { value: 'confirmed', label: 'Confirmed' },
                  { value: 'completed', label: 'Completed' },
                  { value: 'cancelled', label: 'Cancelled' },
                  { value: 'rejected', label: 'Rejected' },
                ]}
              />
            </div>
          </div>

          {loading ? (
            <LoadingBlock title="Loading appointments..." />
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
          ) : appointments.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck2 className="h-6 w-6" />}
              title="No appointments found"
              description="Customer bookings for your workspace will appear here."
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Assigned Staff</TableHead>
                    <TableHead>Date &amp; Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appointments.map((appt) => {
                    const meta = APPOINTMENT_STATUS_META[appt.status]
                    return (
                      <TableRow key={appt.id}>
                        <TableCell>
                          <p className="font-medium text-foreground">
                            {appt.customerDetails.fullName}
                          </p>
                          <p className="text-xs text-text-secondary">
                            {appt.customerDetails.phone}
                          </p>
                        </TableCell>
                        <TableCell className="text-text-secondary">
                          {appt.serviceSnapshot.name}
                        </TableCell>
                        <TableCell className="text-text-secondary">
                          {appt.staffSnapshot.fullName}
                        </TableCell>
                        <TableCell className="text-text-secondary tabular-nums whitespace-nowrap">
                          {appt.appointmentDate} · {appt.startTime}
                        </TableCell>
                        <TableCell>
                          <Badge variant={meta.variant} size="sm" dot>
                            {meta.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Dropdown
                            label={`Actions for ${appt.customerDetails.fullName}`}
                            trigger={
                              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-subtle hover:text-foreground">
                                <MoreHorizontal className="h-4 w-4" />
                              </span>
                            }
                            items={[
                              {
                                id: 'view',
                                label: 'View Details',
                                icon: <Eye className="h-4 w-4" />,
                                onSelect: () => setViewing(appt),
                              },
                              {
                                id: 'confirm',
                                label: 'Confirm',
                                icon: <Check className="h-4 w-4" />,
                                onSelect: () => void handleStatusChange(appt, 'confirmed'),
                              },
                              {
                                id: 'complete',
                                label: 'Mark Completed',
                                icon: <CheckCircle2 className="h-4 w-4" />,
                                onSelect: () => void handleStatusChange(appt, 'completed'),
                              },
                              {
                                id: 'reject',
                                label: 'Reject',
                                icon: <XCircle className="h-4 w-4" />,
                                danger: true,
                                dividerBefore: true,
                                onSelect: () => void handleStatusChange(appt, 'rejected'),
                              },
                              {
                                id: 'cancel',
                                label: 'Cancel',
                                icon: <XCircle className="h-4 w-4" />,
                                danger: true,
                                onSelect: () => void handleStatusChange(appt, 'cancelled'),
                              },
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>

              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={10}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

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
              <dt className="text-xs text-text-muted">Customer</dt>
              <dd className="font-medium text-foreground">
                {viewing.customerDetails.fullName}
              </dd>
              <dd className="text-xs text-text-secondary">
                {viewing.customerDetails.email} · {viewing.customerDetails.phone}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Service</dt>
              <dd className="font-medium text-foreground">
                {viewing.serviceSnapshot.name} ({viewing.serviceSnapshot.duration}m)
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Assigned Staff</dt>
              <dd className="font-medium text-foreground">
                {viewing.staffSnapshot.fullName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Schedule</dt>
              <dd className="font-medium text-foreground">
                {viewing.appointmentDate} · {viewing.startTime}–{viewing.endTime}
              </dd>
            </div>
            {viewing.notes && (
              <div className="col-span-2">
                <dt className="text-xs text-text-muted">Customer Notes</dt>
                <dd className="text-text-secondary">{viewing.notes}</dd>
              </div>
            )}
          </dl>
        )}
      </Modal>
    </div>
  )
}
