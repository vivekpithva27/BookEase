import {
  Activity,
  CalendarCheck2,
  CalendarPlus,
  CreditCard,
  UserPlus,
} from 'lucide-react'
import type { ActivityType, RecentActivityItem } from '../../types/dashboard.ts'
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from '../common/index.ts'

export interface RecentActivitiesSectionProps {
  activities: RecentActivityItem[]
  isDemo: boolean
}

const ACTIVITY_ICON_META: Record<
  ActivityType,
  { icon: typeof CalendarPlus; className: string }
> = {
  appointment_created: {
    icon: CalendarPlus,
    className: 'bg-primary-soft text-primary',
  },
  appointment_confirmed: {
    icon: CalendarCheck2,
    className: 'bg-success-soft text-success-text',
  },
  customer_registered: {
    icon: UserPlus,
    className: 'bg-secondary-soft text-secondary',
  },
  payment_received: {
    icon: CreditCard,
    className: 'bg-success-soft text-success-text',
  },
}

export function RecentActivitiesSection({
  activities,
  isDemo,
}: RecentActivitiesSectionProps) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Recent Activities</CardTitle>
          <CardDescription>Latest workspace events and booking updates.</CardDescription>
        </div>
        {isDemo && (
          <Badge variant="secondary" size="sm">
            Demo Feed
          </Badge>
        )}
      </CardHeader>
      <CardContent className="flex-1">
        {activities.length === 0 ? (
          <EmptyState
            icon={<Activity className="h-5 w-5" />}
            title="No recent activity yet"
            description="Activity events will appear automatically when bookings, customers, and payments are recorded."
            className="py-10"
          />
        ) : (
          <ul className="divide-y divide-border">
            {activities.map((item) => {
              const meta = ACTIVITY_ICON_META[item.type]
              const Icon = meta.icon
              return (
                <li
                  key={item.id}
                  className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${meta.className}`}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-medium text-foreground">
                        {item.title}
                      </p>
                      <span className="text-[11px] whitespace-nowrap text-text-muted">
                        {item.timestamp}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
                      {item.description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
