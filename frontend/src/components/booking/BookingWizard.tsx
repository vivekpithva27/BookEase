import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.ts'
import { useToast } from '../../hooks/useToast.ts'
import { ApiClientError } from '../../services/api.ts'
import {
  createBooking,
  getBookingAvailability,
  listBookableBusinesses,
  listBusinessServices,
  listBusinessStaff,
} from '../../services/bookingApi.ts'
import type {
  AvailabilityResponse,
  AvailabilitySlot,
  BookableBusiness,
  BookingRecord,
} from '../../types/booking.ts'
import type { ServiceItem } from '../../types/service.ts'
import type { StaffMember } from '../../types/staff.ts'
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  LoadingBlock,
  SearchInput,
  Select,
} from '../common/index.ts'
import { Grid } from '../layout/index.ts'

export interface BookingWizardProps {
  onBooked: (booking: BookingRecord) => void
}

const STEPS = [
  { num: 1, label: 'Business' },
  { num: 2, label: 'Service' },
  { num: 3, label: 'Staff' },
  { num: 4, label: 'Date & Time' },
  { num: 5, label: 'Details' },
  { num: 6, label: 'Confirm' },
] as const

function formatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount)
}

function getTodayStrInTz(timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date())
  } catch {
    return new Date().toISOString().slice(0, 10)
  }
}

function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

export function BookingWizard({ onBooked }: BookingWizardProps) {
  const { user } = useAuth()
  const { addToast } = useToast()

  const [step, setStep] = useState(1)

  // Step 1: Businesses
  const [businesses, setBusinesses] = useState<BookableBusiness[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [bizSearch, setBizSearch] = useState('')
  const [bizCategory, setBizCategory] = useState('all')
  const [bizLoading, setBizLoading] = useState(true)
  const [selectedBusiness, setSelectedBusiness] =
    useState<BookableBusiness | null>(null)

  // Step 2: Services
  const [services, setServices] = useState<ServiceItem[]>([])
  const [svcLoading, setSvcLoading] = useState(false)
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null)

  // Step 3: Staff
  const [staffList, setStaffList] = useState<StaffMember[]>([])
  const [staffLoading, setStaffLoading] = useState(false)
  const [selectedStaffId, setSelectedStaffId] = useState<string>('any')

  // Step 4: Date & Time
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [selectedDate, setSelectedDate] = useState('')
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null)
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null)

  // Step 5: Customer Details
  const [customerName, setCustomerName] = useState(() => user?.fullName ?? '')
  const [customerEmail, setCustomerEmail] = useState(() => user?.email ?? '')
  const [customerPhone, setCustomerPhone] = useState(() => user?.phone ?? '')
  const [notes, setNotes] = useState('')
  const [detailErrors, setDetailErrors] = useState<Record<string, string>>({})

  // Step 6: Submit
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [confirmedBooking, setConfirmedBooking] =
    useState<BookingRecord | null>(null)

  // Load businesses
  useEffect(() => {
    let mounted = true
    listBookableBusinesses({ search: bizSearch, category: bizCategory })
      .then((res) => {
        if (!mounted) return
        setBusinesses(res.data.businesses)
        setCategories(res.data.categories)
      })
      .catch(() => {
        if (mounted) setBusinesses([])
      })
      .finally(() => {
        if (mounted) setBizLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [bizSearch, bizCategory])

  // Load services when business selected
  useEffect(() => {
    if (!selectedBusiness) return
    let mounted = true
    listBusinessServices(selectedBusiness.id)
      .then((res) => {
        if (mounted) setServices(res.data.services)
      })
      .catch(() => {
        if (mounted) setServices([])
      })
      .finally(() => {
        if (mounted) setSvcLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [selectedBusiness])

  // Load staff when service selected
  useEffect(() => {
    if (!selectedBusiness || !selectedService) return
    let mounted = true
    listBusinessStaff(selectedBusiness.id, selectedService.id)
      .then((res) => {
        if (mounted) setStaffList(res.data.staff)
      })
      .catch(() => {
        if (mounted) setStaffList([])
      })
      .finally(() => {
        if (mounted) setStaffLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [selectedBusiness, selectedService])

  // Load availability when date or staff changes
  useEffect(() => {
    if (!selectedBusiness || !selectedService || !selectedDate) return
    let mounted = true
    getBookingAvailability({
      businessId: selectedBusiness.id,
      serviceId: selectedService.id,
      date: selectedDate,
      staffId: selectedStaffId,
    })
      .then((res) => {
        if (mounted) setAvailability(res.data)
      })
      .catch(() => {
        if (mounted) setAvailability(null)
      })
      .finally(() => {
        if (mounted) setSlotsLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [selectedBusiness, selectedService, selectedDate, selectedStaffId])

  const todayStr = useMemo(
    () => getTodayStrInTz(selectedBusiness?.timezone ?? 'Asia/Kolkata'),
    [selectedBusiness],
  )
  const maxDateStr = useMemo(
    () => addDaysToDateStr(todayStr, selectedService?.advanceBookingDays ?? 30),
    [todayStr, selectedService],
  )

  const calendarDays = useMemo(() => {
    const firstDay = new Date(Date.UTC(calendarMonth.year, calendarMonth.month, 1))
    const startWeekday = firstDay.getUTCDay()
    const daysInMonth = new Date(
      Date.UTC(calendarMonth.year, calendarMonth.month + 1, 0),
    ).getUTCDate()

    const cells: Array<{ dateStr: string; day: number } | null> = []
    for (let i = 0; i < startWeekday; i++) cells.push(null)
    for (let day = 1; day <= daysInMonth; day++) {
      const m = String(calendarMonth.month + 1).padStart(2, '0')
      const d = String(day).padStart(2, '0')
      cells.push({ dateStr: `${calendarMonth.year}-${m}-${d}`, day })
    }
    return cells
  }, [calendarMonth])

  const selectedStaffName = useMemo(() => {
    if (selectedStaffId === 'any') return 'Any Available Staff'
    return (
      staffList.find((s) => s.id === selectedStaffId)?.fullName ??
      'Selected Staff'
    )
  }, [selectedStaffId, staffList])

  const validateDetails = (): boolean => {
    const errors: Record<string, string> = {}
    if (customerName.trim().length < 2) {
      errors.customerName = 'Full name must be at least 2 characters.'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      errors.customerEmail = 'Please enter a valid email address.'
    }
    if (!/^[+\d][\d\s()-]{6,20}$/.test(customerPhone.trim())) {
      errors.customerPhone = 'Please enter a valid phone number.'
    }
    setDetailErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleConfirmBooking = async () => {
    if (!selectedBusiness || !selectedService || !selectedDate || !selectedSlot) {
      return
    }
    setSubmitting(true)
    setSubmitError(null)
    try {
      const res = await createBooking({
        businessId: selectedBusiness.id,
        serviceId: selectedService.id,
        staffId: selectedStaffId,
        appointmentDate: selectedDate,
        startTime: selectedSlot.startTime,
        customerDetails: {
          fullName: customerName.trim(),
          email: customerEmail.trim().toLowerCase(),
          phone: customerPhone.trim(),
        },
        notes: notes.trim(),
      })
      setConfirmedBooking(res.data.booking)
      addToast({
        variant: 'success',
        title: 'Booking confirmed!',
        description: `Appointment scheduled for ${res.data.booking.appointmentDate} at ${res.data.booking.startTime}.`,
      })
      onBooked(res.data.booking)
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to complete booking. Please try again.'
      setSubmitError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const resetWizard = () => {
    setStep(1)
    setSelectedBusiness(null)
    setSelectedService(null)
    setSelectedStaffId('any')
    setSelectedDate('')
    setSelectedSlot(null)
    setNotes('')
    setConfirmedBooking(null)
    setSubmitError(null)
  }

  if (confirmedBooking) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-success-border bg-success-soft text-success">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-foreground">
            Appointment Request Submitted
          </h2>
          <p className="mt-2 text-sm text-text-secondary">
            Your booking with{' '}
            <strong className="text-foreground">
              {confirmedBooking.businessSnapshot.businessName}
            </strong>{' '}
            is recorded ({confirmedBooking.status}).
          </p>

          <dl className="mx-auto mt-6 grid max-w-lg grid-cols-2 gap-4 rounded-xl border border-border bg-background/60 p-5 text-left text-sm">
            <div>
              <dt className="text-xs text-text-muted">Service</dt>
              <dd className="font-semibold text-foreground">
                {confirmedBooking.serviceSnapshot.name}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Staff</dt>
              <dd className="font-semibold text-foreground">
                {confirmedBooking.staffSnapshot.fullName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Date &amp; Time</dt>
              <dd className="font-semibold text-foreground">
                {confirmedBooking.appointmentDate} · {confirmedBooking.startTime}–
                {confirmedBooking.endTime}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Total Price</dt>
              <dd className="font-semibold text-foreground">
                {formatPrice(
                  confirmedBooking.priceSnapshot.amount,
                  confirmedBooking.priceSnapshot.currency,
                )}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex justify-center gap-3">
            <Button variant="outline" onClick={resetWizard}>
              Book Another Appointment
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stepper */}
      <nav aria-label="Booking steps" className="overflow-x-auto pb-1">
        <ol className="flex min-w-max items-center gap-2 sm:gap-3">
          {STEPS.map((item, idx) => {
            const done = step > item.num
            const active = step === item.num
            return (
              <li key={item.num} className="flex items-center gap-2 sm:gap-3">
                <div
                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-primary bg-primary text-white shadow-xs'
                      : done
                        ? 'border-success-border bg-success-soft text-success-text'
                        : 'border-border bg-surface text-text-secondary'
                  }`}
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-full text-[11px]">
                    {done ? <Check className="h-3.5 w-3.5" /> : item.num}
                  </span>
                  <span>{item.label}</span>
                </div>
                {idx < STEPS.length - 1 && (
                  <span className="h-px w-4 bg-border sm:w-6" aria-hidden="true" />
                )}
              </li>
            )
          })}
        </ol>
      </nav>

      {/* Step 1: Select Business */}
      {step === 1 && (
        <Card>
          <CardContent className="space-y-5 p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Step 1: Select a Business
                </h2>
                <p className="text-sm text-text-secondary">
                  Choose a business to browse its services and availability.
                </p>
              </div>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <SearchInput
                  value={bizSearch}
                  onChange={(e) => setBizSearch(e.target.value)}
                  onClear={() => setBizSearch('')}
                  placeholder="Search businesses..."
                  wrapperClassName="sm:w-52"
                />
                <Select
                  aria-label="Filter businesses by category"
                  value={bizCategory}
                  onChange={(e) => setBizCategory(e.target.value)}
                  wrapperClassName="sm:w-44"
                  options={[
                    { value: 'all', label: 'All categories' },
                    ...categories.map((c) => ({ value: c, label: c })),
                  ]}
                />
              </div>
            </div>

            {bizLoading ? (
              <LoadingBlock title="Loading available businesses..." />
            ) : businesses.length === 0 ? (
              <EmptyState
                icon={<Building2 className="h-6 w-6" />}
                title="No businesses found"
                description="No active businesses match your current search."
              />
            ) : (
              <Grid cols={3} gap="md">
                {businesses.map((biz) => {
                  const selected = selectedBusiness?.id === biz.id
                  return (
                    <button
                      key={biz.id}
                      type="button"
                      onClick={() => {
                        setSvcLoading(true)
                        setSelectedBusiness(biz)
                        setSelectedService(null)
                        setSelectedStaffId('any')
                        setSelectedDate('')
                        setSelectedSlot(null)
                        setStep(2)
                      }}
                      className={`flex cursor-pointer flex-col rounded-xl border p-4 text-left transition-all hover:border-primary/45 hover:shadow-sm ${
                        selected
                          ? 'border-primary bg-primary-soft/40'
                          : 'border-border bg-surface'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {biz.businessLogo ? (
                          <img
                            src={biz.businessLogo}
                            alt={biz.businessName}
                            className="h-11 w-11 shrink-0 rounded-xl border border-border object-cover"
                          />
                        ) : (
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-secondary text-sm font-bold text-white">
                            {biz.businessName.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {biz.businessName}
                          </p>
                          <Badge variant="neutral" size="sm">
                            {biz.businessType}
                          </Badge>
                        </div>
                      </div>
                      {biz.businessDescription && (
                        <p className="mt-3 line-clamp-2 text-xs text-text-secondary">
                          {biz.businessDescription}
                        </p>
                      )}
                      {biz.businessLocation && (
                        <p className="mt-2 flex items-center gap-1 text-xs text-text-muted">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{biz.businessLocation}</span>
                        </p>
                      )}
                    </button>
                  )
                })}
              </Grid>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 2: Select Service */}
      {step === 2 && selectedBusiness && (
        <Card>
          <CardContent className="space-y-5 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Step 2: Select a Service
                </h2>
                <p className="text-sm text-text-secondary">
                  Offered by <strong>{selectedBusiness.businessName}</strong>
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowLeft className="h-4 w-4" />}
                onClick={() => setStep(1)}
              >
                Back
              </Button>
            </div>

            {svcLoading ? (
              <LoadingBlock title="Loading services..." />
            ) : services.length === 0 ? (
              <EmptyState
                icon={<Briefcase className="h-6 w-6" />}
                title="No active services available"
                description="This business has not published any active services yet."
              />
            ) : (
              <Grid cols={2} gap="md">
                {services.map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => {
                      setStaffLoading(true)
                      setSelectedService(svc)
                      setSelectedStaffId('any')
                      setSelectedDate('')
                      setSelectedSlot(null)
                      setStep(3)
                    }}
                    className="flex cursor-pointer items-start gap-4 rounded-xl border border-border bg-surface p-4 text-left transition-all hover:border-primary/45 hover:shadow-sm"
                  >
                    {svc.image ? (
                      <img
                        src={svc.image}
                        alt={svc.name}
                        className="h-14 w-14 shrink-0 rounded-xl border border-border object-cover"
                      />
                    ) : (
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                        <Briefcase className="h-5 w-5" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-foreground">{svc.name}</p>
                        <span className="text-sm font-bold text-primary tabular-nums">
                          {formatPrice(svc.price, svc.currency)}
                        </span>
                      </div>
                      {svc.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-text-secondary">
                          {svc.description}
                        </p>
                      )}
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {svc.duration} mins
                        </span>
                        <Badge variant="success" size="sm">
                          Available
                        </Badge>
                      </div>
                    </div>
                  </button>
                ))}
              </Grid>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 3: Select Staff */}
      {step === 3 && selectedBusiness && selectedService && (
        <Card>
          <CardContent className="space-y-5 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Step 3: Select Staff Member
                </h2>
                <p className="text-sm text-text-secondary">
                  Choose a specialist for <strong>{selectedService.name}</strong>.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowLeft className="h-4 w-4" />}
                onClick={() => setStep(2)}
              >
                Back
              </Button>
            </div>

            {staffLoading ? (
              <LoadingBlock title="Loading available staff..." />
            ) : staffList.length === 0 ? (
              <EmptyState
                icon={<Users className="h-6 w-6" />}
                title="No staff assigned to this service"
                description="Please choose another service or check back later."
              />
            ) : (
              <Grid cols={3} gap="md">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStaffId('any')
                    setStep(4)
                  }}
                  className="flex cursor-pointer flex-col items-start justify-between rounded-xl border border-primary/35 bg-primary-soft/40 p-4 text-left transition-all hover:border-primary hover:shadow-sm"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
                    <Sparkles className="h-5 w-5" />
                  </span>
                  <div className="mt-3">
                    <p className="font-semibold text-foreground">
                      Any Available Staff
                    </p>
                    <p className="mt-1 text-xs text-text-secondary">
                      Automatically match the earliest available specialist.
                    </p>
                  </div>
                </button>

                {staffList.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => {
                      setSelectedStaffId(member.id)
                      setStep(4)
                    }}
                    className="flex cursor-pointer flex-col items-start rounded-xl border border-border bg-surface p-4 text-left transition-all hover:border-primary/45 hover:shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary text-xs font-bold text-white">
                        {member.fullName.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {member.fullName}
                        </p>
                        <p className="truncate text-xs text-text-secondary">
                          {member.jobTitle || 'Specialist'}
                        </p>
                      </div>
                    </div>
                    {member.description && (
                      <p className="mt-3 line-clamp-2 text-xs text-text-secondary">
                        {member.description}
                      </p>
                    )}
                  </button>
                ))}
              </Grid>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 4: Select Date & Time */}
      {step === 4 && selectedBusiness && selectedService && (
        <Card>
          <CardContent className="space-y-5 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Step 4: Select Date &amp; Time
                </h2>
                <p className="text-sm text-text-secondary">
                  Timezone: <strong>{selectedBusiness.timezone}</strong> ·{' '}
                  {selectedService.duration} mins
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowLeft className="h-4 w-4" />}
                onClick={() => setStep(3)}
              >
                Back
              </Button>
            </div>

            <Grid cols={2} gap="lg">
              {/* Calendar */}
              <div className="rounded-xl border border-border bg-background/50 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">
                    {new Date(
                      Date.UTC(calendarMonth.year, calendarMonth.month, 1),
                    ).toLocaleDateString('en-US', {
                      month: 'long',
                      year: 'numeric',
                      timeZone: 'UTC',
                    })}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Previous month"
                      onClick={() =>
                        setCalendarMonth((p) =>
                          p.month === 0
                            ? { year: p.year - 1, month: 11 }
                            : { year: p.year, month: p.month - 1 },
                        )
                      }
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-text-secondary hover:text-foreground"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next month"
                      onClick={() =>
                        setCalendarMonth((p) =>
                          p.month === 11
                            ? { year: p.year + 1, month: 0 }
                            : { year: p.year, month: p.month + 1 },
                        )
                      }
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-text-secondary hover:text-foreground"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-text-muted">
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                    <div key={d} className="py-1">
                      {d}
                    </div>
                  ))}
                </div>

                <div className="mt-1 grid grid-cols-7 gap-1">
                  {calendarDays.map((cell, idx) => {
                    if (!cell) return <div key={`empty-${idx}`} />
                    const disabled =
                      cell.dateStr < todayStr || cell.dateStr > maxDateStr
                    const isSelected = selectedDate === cell.dateStr
                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setSlotsLoading(true)
                          setSelectedSlot(null)
                          setSelectedDate(cell.dateStr)
                        }}
                        className={`h-9 cursor-pointer rounded-lg text-xs font-medium tabular-nums transition-colors ${
                          disabled
                            ? 'cursor-not-allowed text-text-muted/45'
                            : isSelected
                              ? 'bg-primary text-white shadow-xs'
                              : 'bg-surface text-foreground hover:bg-primary-soft hover:text-primary'
                        }`}
                      >
                        {cell.day}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Time slots */}
              <div>
                <p className="mb-3 text-sm font-semibold text-foreground">
                  {selectedDate
                    ? `Available Slots for ${selectedDate}`
                    : 'Choose a date on the calendar'}
                </p>

                {!selectedDate ? (
                  <EmptyState
                    icon={<Calendar className="h-5 w-5" />}
                    title="Select a date"
                    description={`Bookable up to ${selectedService.advanceBookingDays} days in advance.`}
                    className="py-10"
                  />
                ) : slotsLoading ? (
                  <LoadingBlock title="Calculating available slots..." />
                ) : !availability || availability.slots.length === 0 ? (
                  <EmptyState
                    icon={<Clock className="h-5 w-5" />}
                    title="No slots available"
                    description="Try selecting another date or choosing Any Available Staff."
                    className="py-10"
                  />
                ) : (
                  <div className="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                    {availability.slots.map((slot) => {
                      const active = selectedSlot?.startTime === slot.startTime
                      return (
                        <button
                          key={slot.startTime}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          className={`h-10 cursor-pointer rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                            active
                              ? 'border-primary bg-primary text-white shadow-xs'
                              : 'border-border bg-surface text-foreground hover:border-primary/50 hover:bg-primary-soft/50'
                          }`}
                        >
                          {slot.startTime}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </Grid>

            <div className="flex justify-end border-t border-border pt-4">
              <Button
                disabled={!selectedDate || !selectedSlot}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => setStep(5)}
              >
                Continue to Details
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 5: Customer Details */}
      {step === 5 && (
        <Card>
          <CardContent className="space-y-4 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Step 5: Customer Details
                </h2>
                <p className="text-sm text-text-secondary">
                  Verify your contact details and add any booking notes.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowLeft className="h-4 w-4" />}
                onClick={() => setStep(4)}
              >
                Back
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                error={detailErrors.customerName}
                required
              />
              <Input
                label="Email Address"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                error={detailErrors.customerEmail}
                required
              />
            </div>

            <Input
              label="Phone Number"
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              error={detailErrors.customerPhone}
              required
            />

            <div>
              <label
                htmlFor="booking-notes"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Additional Notes
              </label>
              <textarea
                id="booking-notes"
                rows={3}
                placeholder="Any preferences or special requests..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground shadow-xs placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-primary"
              />
            </div>

            <div className="flex justify-end border-t border-border pt-4">
              <Button
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => {
                  if (validateDetails()) setStep(6)
                }}
              >
                Review &amp; Confirm
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 6: Confirmation */}
      {step === 6 && selectedBusiness && selectedService && selectedSlot && (
        <Card>
          <CardContent className="space-y-5 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Step 6: Booking Confirmation
                </h2>
                <p className="text-sm text-text-secondary">
                  Review your appointment summary before confirming.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowLeft className="h-4 w-4" />}
                onClick={() => setStep(5)}
                disabled={submitting}
              >
                Back
              </Button>
            </div>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-soft px-3.5 py-3 text-sm text-danger-text"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <dl className="grid gap-4 rounded-xl border border-border bg-background/60 p-5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-text-muted">Business</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {selectedBusiness.businessName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Service</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {selectedService.name}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Staff Member</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {selectedStaffName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Date &amp; Time</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {selectedDate} · {selectedSlot.startTime}–{selectedSlot.endTime} (
                  {selectedBusiness.timezone})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Duration</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {selectedService.duration} minutes
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Total Price</dt>
                <dd className="mt-0.5 text-base font-bold text-primary">
                  {formatPrice(selectedService.price, selectedService.currency)}
                </dd>
              </div>
              <div className="sm:col-span-2 border-t border-border pt-3">
                <dt className="text-xs text-text-muted">Customer Details</dt>
                <dd className="mt-1 text-foreground">
                  {customerName} · {customerEmail} · {customerPhone}
                </dd>
                {notes && (
                  <p className="mt-1 text-xs text-text-secondary">Notes: {notes}</p>
                )}
              </div>
            </dl>

            <div className="flex justify-end">
              <Button
                size="lg"
                loading={submitting}
                onClick={() => void handleConfirmBooking()}
              >
                {submitting ? 'Confirming...' : 'Confirm Booking'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
