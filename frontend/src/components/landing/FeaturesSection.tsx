import {
  BarChart3,
  CalendarCheck2,
  CalendarClock,
  ContactRound,
  CreditCard,
  Users,
} from 'lucide-react'

const FEATURES = [
  {
    title: 'Online Appointment Booking',
    description:
      'Give customers a simple, always-available way to browse services and reserve open time slots without back-and-forth messages.',
    icon: CalendarCheck2,
  },
  {
    title: 'Smart Calendar Management',
    description:
      'Visualize daily and weekly schedules, block unavailable hours, and avoid overlapping appointments automatically.',
    icon: CalendarClock,
  },
  {
    title: 'Staff Management',
    description:
      'Organize team profiles, assign specific services to staff members, and balance workloads across your schedule.',
    icon: Users,
  },
  {
    title: 'Customer Management',
    description:
      'Keep client details, booking history, and visit notes structured in one searchable directory.',
    icon: ContactRound,
  },
  {
    title: 'Payment Tracking',
    description:
      'Record booking payments, monitor pending balances, and keep invoice statuses organized alongside each appointment.',
    icon: CreditCard,
  },
  {
    title: 'Business Analytics',
    description:
      'Review booking trends, peak hours, and service demand to make informed operational decisions.',
    icon: BarChart3,
  },
] as const

export function FeaturesSection() {
  return (
    <section id="features" className="bg-surface py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Platform Features
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Everything You Need to Manage Your Business
          </h2>
          <p className="mt-4 text-base leading-relaxed text-text-secondary">
            Purpose-built tools to streamline scheduling, organize teams, and deliver a
            polished booking experience for every customer.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ title, description, icon: Icon }) => (
            <div
              key={title}
              className="group rounded-2xl border border-border bg-surface p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-primary/35 hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/15 bg-primary-soft text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-white">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-5 text-lg font-semibold tracking-tight text-foreground">
                {title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-text-secondary">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
