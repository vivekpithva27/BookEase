import {
  CalendarDays,
  Check,
  Clock,
  Globe,
  ShieldCheck,
  Smile,
} from 'lucide-react'
import { useState } from 'react'
import { cn } from '../../utils/cn.ts'
import { Badge } from '../common/index.ts'

const BENEFITS = [
  {
    title: 'Save administrative time',
    description:
      'Replace phone tag and spreadsheet tracking with structured self-service scheduling.',
    icon: Clock,
  },
  {
    title: 'Reduce scheduling conflicts',
    description:
      'Keep staff availability, service durations, and time slots clearly separated to prevent double-booking.',
    icon: ShieldCheck,
  },
  {
    title: 'Manage bookings from anywhere',
    description:
      'Stay updated on upcoming appointments across desktop, tablet, and mobile screens.',
    icon: Globe,
  },
  {
    title: 'Improve customer experience',
    description:
      'Let clients see real availability and confirm appointments quickly with clarity.',
    icon: Smile,
  },
] as const

const PREVIEW_DAYS = [
  { id: 'mon', label: 'Mon', day: '14' },
  { id: 'tue', label: 'Tue', day: '15' },
  { id: 'wed', label: 'Wed', day: '16' },
  { id: 'thu', label: 'Thu', day: '17' },
  { id: 'fri', label: 'Fri', day: '18' },
] as const

const TIME_SLOTS = [
  { time: '09:30 AM', status: 'available' },
  { time: '10:30 AM', status: 'booked' },
  { time: '11:30 AM', status: 'available' },
  { time: '01:00 PM', status: 'available' },
  { time: '02:30 PM', status: 'booked' },
  { time: '04:00 PM', status: 'available' },
] as const

export function BenefitsSection() {
  const [selectedDay, setSelectedDay] = useState('wed')
  const [selectedSlot, setSelectedSlot] = useState('11:30 AM')

  return (
    <section className="bg-surface py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left benefits list */}
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold tracking-wider text-primary uppercase">
              Why BookEase
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Built to Save Hours Every Single Week
            </h2>
            <p className="mt-4 text-base leading-relaxed text-text-secondary">
              Spend less time coordinating schedules and more time delivering great
              service to your customers.
            </p>

            <div className="mt-8 space-y-5">
              {BENEFITS.map(({ title, description, icon: Icon }) => (
                <div key={title} className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary-soft text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-foreground">
                      {title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right interactive appointment calendar preview */}
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl border border-border bg-background p-5 shadow-md sm:p-6">
              <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <CalendarDays className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      Appointment Calendar
                    </h3>
                    <p className="text-xs text-text-secondary">
                      Interactive slot preview
                    </p>
                  </div>
                </div>
                <Badge variant="primary" size="sm">
                  Demo UI
                </Badge>
              </div>

              {/* Day selector */}
              <div className="mt-5 grid grid-cols-5 gap-2">
                {PREVIEW_DAYS.map((day) => {
                  const isActive = day.id === selectedDay
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => setSelectedDay(day.id)}
                      aria-pressed={isActive}
                      className={cn(
                        'flex cursor-pointer flex-col items-center rounded-xl border px-2 py-2.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                        isActive
                          ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                          : 'border-border bg-surface text-text-secondary hover:border-border-strong hover:text-foreground',
                      )}
                    >
                      <span className="text-[11px] font-medium opacity-85">
                        {day.label}
                      </span>
                      <span className="mt-0.5 text-base font-bold tabular-nums">
                        {day.day}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Slot picker */}
              <div className="mt-5">
                <p className="mb-2.5 text-xs font-semibold tracking-wider text-text-secondary uppercase">
                  Available Slots
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {TIME_SLOTS.map((slot) => {
                    const isBooked = slot.status === 'booked'
                    const isSelected = !isBooked && selectedSlot === slot.time
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={isBooked}
                        onClick={() => setSelectedSlot(slot.time)}
                        className={cn(
                          'flex h-10 cursor-pointer items-center justify-center rounded-lg border text-xs font-semibold transition-all duration-150',
                          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                          isBooked &&
                            'cursor-not-allowed border-border bg-surface-subtle text-text-muted line-through',
                          !isBooked &&
                            isSelected &&
                            'border-primary bg-primary-soft text-primary',
                          !isBooked &&
                            !isSelected &&
                            'border-border bg-surface text-foreground hover:border-primary/40',
                        )}
                      >
                        {slot.time}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Summary pill */}
              <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-success-border bg-success-soft px-4 py-3">
                <div className="flex items-center gap-2 text-xs font-medium text-success-text">
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Selected preview slot:{' '}
                    <strong className="font-semibold capitalize">
                      {PREVIEW_DAYS.find((d) => d.id === selectedDay)?.label}{' '}
                      {PREVIEW_DAYS.find((d) => d.id === selectedDay)?.day}
                    </strong>{' '}
                    at <strong className="font-semibold">{selectedSlot}</strong>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
