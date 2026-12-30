import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarCheck2,
  CalendarClock,
  IndianRupee,
  Minus,
  Users,
} from 'lucide-react'
import type { DashboardMetrics, MetricComparison } from '../../types/dashboard.ts'
import { Card, CardContent } from '../common/index.ts'
import { Grid } from '../layout/index.ts'

export interface StatCardsGridProps {
  metrics: DashboardMetrics
  isDemo: boolean
}

function formatCurrencyInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

function ComparisonPill({ comparison }: { comparison?: MetricComparison }) {
  if (!comparison) return null

  const Icon =
    comparison.direction === 'up'
      ? ArrowUpRight
      : comparison.direction === 'down'
        ? ArrowDownRight
        : Minus

  const colorClass =
    comparison.direction === 'up'
      ? 'bg-success-soft text-success-text border-success-border'
      : comparison.direction === 'down'
        ? 'bg-danger-soft text-danger-text border-danger-border'
        : 'bg-surface-subtle text-text-secondary border-border'

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${colorClass}`}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      <span>{comparison.percentageChange > 0 ? `+${comparison.percentageChange}` : comparison.percentageChange}</span>
    </span>
  )
}

export function StatCardsGrid({ metrics, isDemo }: StatCardsGridProps) {
  const cards = [
    {
      label: 'Total Appointments',
      value: metrics.totalAppointments.toLocaleString('en-IN'),
      caption: isDemo
        ? 'Illustrative monthly total'
        : 'Synced once Appointments module is active',
      icon: CalendarCheck2,
      iconBg: 'bg-primary-soft text-primary',
      comparison: metrics.comparisons?.totalAppointments,
    },
    {
      label: "Today's Appointments",
      value: metrics.todaysAppointments.toLocaleString('en-IN'),
      caption: isDemo
        ? 'Illustrative bookings scheduled today'
        : 'No appointments recorded for today',
      icon: CalendarClock,
      iconBg: 'bg-secondary-soft text-secondary',
      comparison: metrics.comparisons?.todaysAppointments,
    },
    {
      label: 'Total Customers',
      value: metrics.totalCustomers.toLocaleString('en-IN'),
      caption: isDemo
        ? 'Illustrative unique customers'
        : 'Synced once Customers module is active',
      icon: Users,
      iconBg: 'bg-primary-soft text-primary',
      comparison: metrics.comparisons?.totalCustomers,
    },
    {
      label: 'Total Revenue',
      value: formatCurrencyInr(metrics.totalRevenue),
      caption: isDemo
        ? 'Illustrative successful payments'
        : 'Calculated from successful payments',
      icon: IndianRupee,
      iconBg: 'bg-success-soft text-success-text',
      comparison: metrics.comparisons?.totalRevenue,
    },
  ] as const

  return (
    <Grid cols={4} gap="md">
      {cards.map(({ label, value, caption, icon: Icon, iconBg, comparison }) => (
        <Card key={label} interactive>
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <span className="text-xs font-medium text-text-secondary">
                {label}
              </span>
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconBg}`}
                aria-hidden="true"
              >
                <Icon className="h-4.5 w-4.5" />
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-baseline gap-2">
              <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-[1.7rem]">
                {value}
              </span>
              {metrics.comparisonsAvailable && comparison && (
                <ComparisonPill comparison={comparison} />
              )}
            </div>

            <p className="mt-1.5 text-xs text-text-muted">{caption}</p>
          </CardContent>
        </Card>
      ))}
    </Grid>
  )
}
