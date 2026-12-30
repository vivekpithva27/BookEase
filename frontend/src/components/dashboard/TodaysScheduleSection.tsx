import { CalendarClock, Clock, UserCheck } from 'lucide-react'
import {
  APPOINTMENT_STATUS_META,
  type ScheduleTimelineItem,
} from '../../types/dashboard.ts'
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from '../common/index.ts'

export interface TodaysScheduleSectionProps {
  schedule: ScheduleTimelineItem[]
  isDemo: boolean
}

export function TodaysScheduleSection({
  schedule,
  isDemo,
}: TodaysScheduleSectionProps) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Today&apos;s Schedule</CardTitle>
          <CardDescription>Chronological timeline for today&apos;s bookings.</CardDescription>
        </div>
        {isDemo && (
          <Badge variant="secondary" size="sm">
            Demo Timeline
          </Badge>
        )}
      </CardHeader>
      <CardContent className="flex-1">
        {schedule.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="h-5 w-5" />}
            title="No appointments scheduled today"
            description="Today's timeline will populate as soon as appointments are booked for the current day."
            className="py-10"
          />
        ) : (
          <ol className="relative space-y-4 border-l border-border pl-5 ml-2">
            {schedule.map((item) => {
              const statusMeta = APPOINTMENT_STATUS_META[item.status]
              return (
                <li key={item.id} className="relative">
                  <span
                    className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-primary"
                    aria-hidden="true"
                  />
                  <div className="rounded-xl border border-border bg-background/60 p-3.5 transition-colors hover:border-border-strong">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary tabular-nums">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.time}
                      </span>
                      <Badge variant={statusMeta.variant} size="sm" dot>
                        {statusMeta.label}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-foreground">
                      {item.serviceName}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
                      <span>Customer: {item.customerName}</span>
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
                        {item.staffName}
                      </span>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
