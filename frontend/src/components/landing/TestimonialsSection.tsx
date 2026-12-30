import { Quote } from 'lucide-react'
import { Badge } from '../common/index.ts'

const SAMPLE_TESTIMONIALS = [
  {
    id: 't1',
    quote:
      'Having one place for service menus, stylist schedules, and online bookings helps our front desk stay calm during busy weekends.',
    roleLabel: 'Salon Operations Example',
    category: 'Hair & Beauty Studio',
  },
  {
    id: 't2',
    quote:
      'Clear time slots and organized appointment history reduce double-bookings and make rescheduling straightforward for both staff and visitors.',
    roleLabel: 'Clinic Reception Example',
    category: 'Outpatient Clinic',
  },
  {
    id: 't3',
    quote:
      'Clients pick an open consultation slot directly, and I spend far less time exchanging scheduling messages each week.',
    roleLabel: 'Independent Practice Example',
    category: 'Advisory & Consulting',
  },
] as const

export function TestimonialsSection() {
  return (
    <section className="bg-surface py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <div className="flex justify-center">
            <Badge variant="secondary" size="sm">
              Illustrative Demo Content
            </Badge>
          </div>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Designed Around Real Scheduling Workflows
          </h2>
          <p className="mt-4 text-base leading-relaxed text-text-secondary">
            Sample scenarios illustrating how different service businesses plan to use
            BookEase. These are demo examples, not live customer endorsements.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {SAMPLE_TESTIMONIALS.map((item) => (
            <figure
              key={item.id}
              className="flex flex-col rounded-2xl border border-border bg-background p-6 shadow-xs transition-colors hover:border-border-strong"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Quote className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-text-muted">
                  Sample
                </span>
              </div>
              <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-foreground">
                &ldquo;{item.quote}&rdquo;
              </blockquote>
              <figcaption className="mt-5 border-t border-border pt-4">
                <p className="text-sm font-semibold text-foreground">
                  {item.roleLabel}
                </p>
                <p className="text-xs text-text-secondary">{item.category}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
