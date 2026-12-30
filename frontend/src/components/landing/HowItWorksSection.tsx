import { Building2, CalendarCheck2, Clock } from 'lucide-react'

const STEPS = [
  {
    number: '01',
    title: 'Create Your Business Profile',
    description:
      'Add your business name, location, operating hours, and contact details so customers know who they are booking with.',
    icon: Building2,
  },
  {
    number: '02',
    title: 'Add Services and Availability',
    description:
      'Define service durations, pricing, staff assignments, and open time slots tailored to your weekly schedule.',
    icon: Clock,
  },
  {
    number: '03',
    title: 'Start Accepting Appointments',
    description:
      'Share your booking flow, receive structured reservations, and manage upcoming visits from a single view.',
    icon: CalendarCheck2,
  },
] as const

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="border-y border-border bg-background py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            How It Works
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Up and Running in Three Simple Steps
          </h2>
          <p className="mt-4 text-base leading-relaxed text-text-secondary">
            Move from manual scheduling to an organized online booking workflow without
            complicated setup.
          </p>
        </div>

        <div className="relative mt-14 grid gap-6 lg:grid-cols-3 lg:gap-8">
          {/* Desktop timeline connector */}
          <div
            className="pointer-events-none absolute top-10 right-16 left-16 hidden h-px bg-gradient-to-r from-primary/20 via-secondary/35 to-primary/20 lg:block"
            aria-hidden="true"
          />

          {STEPS.map(({ number, title, description, icon: Icon }) => (
            <div
              key={number}
              className="relative rounded-2xl border border-border bg-surface p-6 shadow-xs transition-all duration-200 hover:border-border-strong hover:shadow-sm sm:p-7"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-secondary text-white shadow-xs">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-sm font-bold text-primary">
                  Step {number}
                </span>
              </div>
              <h3 className="mt-6 text-lg font-semibold tracking-tight text-foreground">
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
