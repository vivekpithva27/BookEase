import {
  ArrowUpRight,
  Calendar,
  Clock,
  IndianRupee,
  TrendingUp,
} from 'lucide-react'
import { Badge } from '../common/index.ts'

const REVENUE_BARS = [
  { day: 'M', height: 42 },
  { day: 'T', height: 64 },
  { day: 'W', height: 55 },
  { day: 'T', height: 78 },
  { day: 'F', height: 92 },
  { day: 'S', height: 70 },
  { day: 'S', height: 48 },
] as const

const UPCOMING_BOOKINGS = [
  {
    id: 'b1',
    service: 'Strategy Consultation',
    client: 'Sample Client A',
    time: '10:00 AM',
    status: 'Confirmed' as const,
    variant: 'success' as const,
  },
  {
    id: 'b2',
    service: 'Haircut & Styling',
    client: 'Sample Client B',
    time: '11:30 AM',
    status: 'Pending' as const,
    variant: 'warning' as const,
  },
  {
    id: 'b3',
    service: 'Personal Training',
    client: 'Sample Client C',
    time: '02:00 PM',
    status: 'Confirmed' as const,
    variant: 'success' as const,
  },
] as const

const CALENDAR_DAYS = [
  { label: 'Mo', date: 14, hasBooking: false, active: false },
  { label: 'Tu', date: 15, hasBooking: true, active: false },
  { label: 'We', date: 16, hasBooking: true, active: true },
  { label: 'Th', date: 17, hasBooking: true, active: false },
  { label: 'Fr', date: 18, hasBooking: true, active: false },
  { label: 'Sa', date: 19, hasBooking: false, active: false },
  { label: 'Su', date: 20, hasBooking: false, active: false },
] as const

export function DashboardPreview() {
  return (
    <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
      {/* Subtle ambient glow behind preview */}
      <div
        className="pointer-events-none absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-tr from-primary/15 via-secondary/10 to-transparent blur-2xl"
        aria-hidden="true"
      />

      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-lg">
        {/* Window chrome */}
        <div className="flex items-center justify-between border-b border-border bg-surface-subtle/60 px-4 py-2.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-danger/60" />
            <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-success/60" />
          </div>
          <span className="rounded-md border border-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-text-secondary">
            Sample Dashboard Preview
          </span>
          <span className="w-10" aria-hidden="true" />
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          {/* Top KPI Row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border bg-background/70 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-text-secondary">
                  Total Appointments
                </span>
                <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  128
                </span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-success-text">
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  14%
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-text-muted">Sample monthly total</p>
            </div>

            <div className="rounded-xl border border-border bg-background/70 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-text-secondary">
                  Revenue Overview
                </span>
                <IndianRupee className="h-4 w-4 text-secondary" aria-hidden="true" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  ₹48.5k
                </span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-success-text">
                  <TrendingUp className="h-3 w-3" aria-hidden="true" />
                  18%
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-text-muted">Illustrative metric</p>
            </div>
          </div>

          {/* Revenue Bars + Mini Calendar */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-background/70 p-3.5">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Weekly Activity
                </span>
                <span className="text-[11px] text-text-muted">7 days</span>
              </div>
              <div
                className="flex h-20 items-end justify-between gap-1.5"
                aria-hidden="true"
              >
                {REVENUE_BARS.map((bar, idx) => (
                  <div key={idx} className="flex flex-1 flex-col items-center gap-1.5">
                    <div className="flex h-16 w-full items-end rounded-sm bg-surface-subtle/90">
                      <div
                        className="w-full rounded-sm bg-gradient-to-t from-primary to-secondary/85 transition-all"
                        style={{ height: `${bar.height}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-text-muted">
                      {bar.day}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-background/70 p-3.5">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Calendar Preview
                </span>
                <span className="text-[11px] font-medium text-primary">
                  This Week
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {CALENDAR_DAYS.map((item) => (
                  <div
                    key={item.date}
                    className={`flex flex-col items-center rounded-lg py-1.5 text-[11px] ${
                      item.active
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'bg-surface text-text-secondary border border-border/70'
                    }`}
                  >
                    <span className="text-[10px] opacity-80">{item.label}</span>
                    <span className="mt-0.5 font-semibold tabular-nums">
                      {item.date}
                    </span>
                    <span
                      className={`mt-1 h-1 w-1 rounded-full ${
                        item.active
                          ? 'bg-white'
                          : item.hasBooking
                            ? 'bg-primary'
                            : 'bg-transparent'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-text-secondary">
                4 slots booked today · 2 available
              </p>
            </div>
          </div>

          {/* Upcoming Bookings */}
          <div className="rounded-xl border border-border bg-background/70 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                Upcoming Bookings
              </span>
              <span className="text-[11px] text-text-muted">Today</span>
            </div>
            <div className="divide-y divide-border">
              {UPCOMING_BOOKINGS.map((booking) => (
                <div
                  key={booking.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {booking.service}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-text-secondary">
                      <Clock className="h-3 w-3 shrink-0 text-text-muted" aria-hidden="true" />
                      <span>{booking.time}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{booking.client}</span>
                    </p>
                  </div>
                  <Badge variant={booking.variant} size="sm" dot>
                    {booking.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
