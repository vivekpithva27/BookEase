import { Check } from 'lucide-react'
import { cn } from '../../utils/cn.ts'
import { Badge, Button } from '../common/index.ts'

export interface PricingSectionProps {
  onSelectPlan: () => void
}

const PLANS = [
  {
    name: 'Starter',
    price: 'Free',
    period: '',
    description: 'Essential tools for solo operators getting started with online booking.',
    highlighted: false,
    cta: 'Start Free',
    features: [
      'Basic booking page',
      'Limited services',
      'Basic appointment management',
    ],
  },
  {
    name: 'Professional',
    price: '₹499',
    period: '/month',
    description: 'Complete scheduling, staff coordination, and insights for growing teams.',
    highlighted: true,
    cta: 'Get Started',
    features: [
      'More services',
      'Staff management',
      'Advanced scheduling',
      'Business analytics',
    ],
  },
  {
    name: 'Business',
    price: '₹999',
    period: '/month',
    description: 'Expanded capacity, reporting, and priority support for larger businesses.',
    highlighted: false,
    cta: 'Get Started',
    features: [
      'Multiple staff members',
      'Advanced reporting',
      'Priority support',
      'Extended business management',
    ],
  },
] as const

export function PricingSection({ onSelectPlan }: PricingSectionProps) {
  return (
    <section
      id="pricing"
      className="border-y border-border bg-background py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Pricing
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Simple, Transparent Plans
          </h2>
          <p className="mt-4 text-base leading-relaxed text-text-secondary">
            Choose the plan that fits your team today and scale as your bookings grow.
          </p>
          <p className="mt-2 text-xs text-text-muted">
            Note: Prices shown below are illustrative demo plans and not live billing subscriptions.
          </p>
        </div>

        <div className="mt-14 grid items-stretch gap-6 lg:grid-cols-3 lg:gap-7">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={cn(
                'relative flex flex-col rounded-2xl border p-6 transition-all duration-200 sm:p-7',
                plan.highlighted
                  ? 'border-primary bg-surface shadow-lg ring-1 ring-primary/20 lg:-my-2 lg:py-9'
                  : 'border-border bg-surface shadow-xs hover:border-border-strong hover:shadow-sm',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-foreground">
                  {plan.name}
                </h3>
                {plan.highlighted && (
                  <Badge variant="primary" size="sm">
                    Most Popular
                  </Badge>
                )}
              </div>

              <div className="mt-5 flex items-baseline gap-1">
                <span className="text-4xl font-bold tracking-tight text-foreground tabular-nums">
                  {plan.price}
                </span>
                {plan.period && (
                  <span className="text-sm font-medium text-text-secondary">
                    {plan.period}
                  </span>
                )}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-text-secondary">
                {plan.description}
              </p>

              <ul className="mt-6 flex-1 space-y-3 border-t border-border pt-6">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2.5 text-sm text-foreground"
                  >
                    <Check
                      className={cn(
                        'mt-0.5 h-4 w-4 shrink-0',
                        plan.highlighted ? 'text-primary' : 'text-success',
                      )}
                      aria-hidden="true"
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                <Button
                  variant={plan.highlighted ? 'primary' : 'outline'}
                  fullWidth
                  size="lg"
                  onClick={onSelectPlan}
                >
                  {plan.cta}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
