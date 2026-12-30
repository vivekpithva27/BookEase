import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Settings2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { BusinessAvailabilityModal } from '../components/calendar/BusinessAvailabilityModal.tsx'
import { CalendarAppointmentsViews } from '../components/calendar/CalendarAppointmentsViews.tsx'
import {
  Badge,
  Button,
  Card,
  CardContent,
  LoadingBlock,
  Modal,
  SearchInput,
  Select,
  Tabs,
} from '../components/common/index.ts'
import { PageHeader } from '../components/layout/index.ts'
import { useToast } from '../hooks/useToast.ts'
import { ApiClientError } from '../services/api.ts'
import {
  getCalendarAppointments,
  getCalendarAvailability,
  rescheduleCalendarAppointment,
} from '../services/calendarApi.ts'
import { listServices } from '../services/serviceApi.ts'
import { listStaff } from '../services/staffApi.ts'
import type { BookingRecord } from '../types/booking.ts'
import type {
  CalendarViewMode,
  StaffScheduleSummary,
} from '../types/calendar.ts'
import {
  APPOINTMENT_STATUS_META,
  type AppointmentStatus,
} from '../types/dashboard.ts'
import type { ServiceItem } from '../types/service.ts'
import type { StaffMember } from '../types/staff.ts'

export interface CalendarPageProps {
  onAddAppointment: () => void
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

function getDateRangeForView(
  view: CalendarViewMode,
  anchorDate: string,
): { startDate: string; endDate: string } {
  if (view === 'day') {
    return { startDate: anchorDate, endDate: anchorDate }
  }
  if (view === 'week') {
    const [y, m, d] = anchorDate.split('-').map(Number)
    const dt = new Date(Date.UTC(y, m - 1, d))
    const day = dt.getUTCDay()
    const diffToMon = day === 0 ? -6 : 1 - day
    dt.setUTCDate(dt.getUTCDate() + diffToMon)
    const startDate = dt.toISOString().slice(0, 10)
    return { startDate, endDate: addDays(startDate, 6) }
  }
  const [y, m] = anchorDate.split('-').map(Number)
  const startDate = `${y}-${String(m).padStart(2, '0')}-01`
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const endDate = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`
  return { startDate, endDate }
}

export function CalendarPage({ onAddAppointment }: CalendarPageProps) {
  const { addToast } = useToast()

  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10))
  const [viewMode, setViewMode] = useState<CalendarViewMode>('week')
  const [anchorDate, setAnchorDate] = useState(todayStr)

  const [staffFilter, setStaffFilter] = useState('all')
  const [serviceFilter, setServiceFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all')
  const [search, setSearch] = useState('')

  const [appointments, setAppointments] = useState<BookingRecord[]>([])
  const [staffList, setStaffList] = useState<StaffMember[]>([])
  const [services, setServices] = useState<ServiceItem[]>([])
  const [staffSchedules, setStaffSchedules] = useState<StaffScheduleSummary[]>([])
  const [timezone, setTimezone] = useState('Asia/Kolkata')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const [selectedAppt, setSelectedAppt] = useState<BookingRecord | null>(null)
  const [availabilityModalOpen, setAvailabilityModalOpen] = useState(false)

  const reload = useCallback(() => setRefreshTick((t) => t + 1), [])

  useEffect(() => {
    let mounted = true
    Promise.all([listStaff({ limit: 50 }), listServices({ limit: 50 })])
      .then(([stRes, svcRes]) => {
        if (!mounted) return
        setStaffList(stRes.data.staff)
        setServices(svcRes.data.services)
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [])

  const { startDate, endDate } = useMemo(
    () => getDateRangeForView(viewMode, anchorDate),
    [viewMode, anchorDate],
  )

  useEffect(() => {
    let mounted = true
    Promise.all([
      getCalendarAppointments({
        startDate,
        endDate,
        staffId: staffFilter,
        serviceId: serviceFilter,
        status: statusFilter,
        search,
      }),
      getCalendarAvailability({ date: anchorDate, staffId: staffFilter }),
    ])
      .then(([apptRes, availRes]) => {
        if (!mounted) return
        setAppointments(apptRes.data.appointments)
        setTimezone(apptRes.data.timezone)
        setStaffSchedules(availRes.data.staffSchedules)
        setError(null)
      })
      .catch((err: unknown) => {
        if (mounted) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'Failed to load calendar schedule.',
          )
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [
    startDate,
    endDate,
    anchorDate,
    staffFilter,
    serviceFilter,
    statusFilter,
    search,
    refreshTick,
  ])

  const stepCalendar = (direction: -1 | 1) => {
    if (viewMode === 'day') {
      setAnchorDate((d) => addDays(d, direction))
    } else if (viewMode === 'week') {
      setAnchorDate((d) => addDays(d, direction * 7))
    } else {
      const [y, m] = anchorDate.split('-').map(Number)
      const dt = new Date(Date.UTC(y, m - 1 + direction, 1))
      setAnchorDate(dt.toISOString().slice(0, 10))
    }
  }

  const handleDropReschedule = async (
    appointmentId: string,
    targetDate: string,
    targetTime: string,
    targetStaffId?: string,
  ) => {
    const previous = appointments
    try {
      const res = await rescheduleCalendarAppointment(appointmentId, {
        appointmentDate: targetDate,
        startTime: targetTime,
        ...(targetStaffId ? { staffId: targetStaffId } : {}),
      })
      setAppointments((prev) =>
        prev.map((a) => (a.id === appointmentId ? res.data.appointment : a)),
      )
      addToast({
        variant: 'success',
        title: 'Appointment rescheduled',
        description: `Moved to ${targetDate} at ${targetTime}.`,
      })
      reload()
    } catch (err) {
      setAppointments(previous)
      addToast({
        variant: 'danger',
        title: 'Cannot move appointment',
        description:
          err instanceof ApiClientError
            ? err.message
            : 'Target slot conflicts with schedule.',
      })
    }
  }

  const filteredStaffForDay =
    staffFilter === 'all'
      ? staffList
      : staffList.filter((s) => s.id === staffFilter)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar & Scheduling"
        description={`Today: ${todayStr} · Timezone: ${timezone}`}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Settings2 className="h-4 w-4" />}
              onClick={() => setAvailabilityModalOpen(true)}
            >
              Business Availability
            </Button>
            <Button
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={onAddAppointment}
            >
              Add Appointment
            </Button>
          </div>
        }
      />

      {/* Toolbar: Navigation + View Switcher + Filters */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAnchorDate(todayStr)}
              >
                Today
              </Button>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous"
                  onClick={() => stepCalendar(-1)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-text-secondary hover:text-foreground"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next"
                  onClick={() => stepCalendar(1)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-text-secondary hover:text-foreground"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <span className="ml-1 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <Calendar className="h-4 w-4 text-primary" />
                {viewMode === 'day'
                  ? anchorDate
                  : `${startDate} — ${endDate}`}
              </span>
            </div>

            <Tabs
              variant="pill"
              activeTab={viewMode}
              onChange={(id) => setViewMode(id as CalendarViewMode)}
              items={[
                { id: 'day', label: 'Day' },
                { id: 'week', label: 'Week' },
                { id: 'month', label: 'Month' },
              ]}
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <SearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
              placeholder="Search customer, service, staff..."
            />
            <Select
              aria-label="Filter by staff"
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All staff members' },
                ...staffList.map((s) => ({ value: s.id, label: s.fullName })),
              ]}
            />
            <Select
              aria-label="Filter by service"
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All services' },
                ...services.map((s) => ({ value: s.id, label: s.name })),
              ]}
            />
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | AppointmentStatus)
              }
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

          {/* Staff availability strip */}
          {staffSchedules.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3 text-xs">
              <span className="font-semibold text-text-secondary">
                Staff on {anchorDate}:
              </span>
              {staffSchedules.map((s) => (
                <span
                  key={s.staffId}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      s.isAvailable ? 'bg-success' : 'bg-text-muted'
                    }`}
                  />
                  <span className="font-medium text-foreground">{s.fullName}</span>
                  <span className="text-text-muted">({s.appointmentCount})</span>
                </span>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {loading ? (
        <LoadingBlock title="Loading calendar..." />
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
      ) : (
        <CalendarAppointmentsViews
          viewMode={viewMode}
          anchorDate={anchorDate}
          todayStr={todayStr}
          appointments={appointments}
          staffList={filteredStaffForDay}
          onSelectAppointment={setSelectedAppt}
          onSelectDateFromMonth={(dateStr) => {
            setAnchorDate(dateStr)
            setViewMode('day')
          }}
          onDropReschedule={handleDropReschedule}
        />
      )}

      {/* Appointment Details Modal */}
      <Modal
        open={Boolean(selectedAppt)}
        onClose={() => setSelectedAppt(null)}
        title="Appointment Details"
        footer={
          <Button variant="outline" onClick={() => setSelectedAppt(null)}>
            Close
          </Button>
        }
      >
        {selectedAppt && (
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-text-muted">Customer</dt>
              <dd className="font-semibold text-foreground">
                {selectedAppt.customerDetails.fullName}
              </dd>
              <dd className="text-xs text-text-secondary">
                {selectedAppt.customerDetails.phone}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Service</dt>
              <dd className="font-semibold text-foreground">
                {selectedAppt.serviceSnapshot.name}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Staff</dt>
              <dd className="font-semibold text-foreground">
                {selectedAppt.staffSnapshot.fullName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Time</dt>
              <dd className="flex items-center gap-1 font-semibold text-foreground">
                <Clock className="h-3.5 w-3.5 text-primary" />
                {selectedAppt.appointmentDate} · {selectedAppt.startTime}–
                {selectedAppt.endTime}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Status</dt>
              <dd className="mt-1">
                <Badge
                  variant={APPOINTMENT_STATUS_META[selectedAppt.status].variant}
                  size="sm"
                  dot
                >
                  {APPOINTMENT_STATUS_META[selectedAppt.status].label}
                </Badge>
              </dd>
            </div>
          </dl>
        )}
      </Modal>

      <BusinessAvailabilityModal
        open={availabilityModalOpen}
        onClose={() => setAvailabilityModalOpen(false)}
        onSaved={reload}
      />
    </div>
  )
}
