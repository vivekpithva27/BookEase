import { CalendarPlus, CalendarDays, PlusCircle, UserPlus } from 'lucide-react'
import type { BusinessSection } from '../../types/dashboard.ts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../common/index.ts'
import { Grid } from '../layout/index.ts'

export interface QuickActionsSectionProps {
  onSelectSection: (section: BusinessSection) => void
}

const ACTIONS = [
  {
    section: 'services' as const,
    label: 'Add New Service',
    description: 'Configure service catalog & pricing',
    icon: PlusCircle,
    accent: 'text-primary bg-primary-soft',
  },
  {
    section: 'staff' as const,
    label: 'Add Staff Member',
    description: 'Manage team availability & roles',
    icon: UserPlus,
    accent: 'text-secondary bg-secondary-soft',
  },
  {
    section: 'calendar' as const,
    label: 'View Calendar',
    description: 'Open schedule & time slots',
    icon: CalendarDays,
    accent: 'text-primary bg-primary-soft',
  },
  {
    section: 'appointments' as const,
    label: 'Create Booking',
    description: 'Manage or add appointments',
    icon: CalendarPlus,
    accent: 'text-success-text bg-success-soft',
  },
] as const

export function QuickActionsSection({ onSelectSection }: QuickActionsSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
        <CardDescription>
          Jump directly to workspace modules (placeholders until CRUD steps are built).
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Grid cols={4} gap="sm">
          {ACTIONS.map(({ section, label, description, icon: Icon, accent }) => (
            <button
              key={label}
              type="button"
              onClick={() => onSelectSection(section)}
              className="group flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background/60 p-3.5 text-left transition-all duration-150 hover:border-primary/35 hover:bg-surface hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${accent}`}
                aria-hidden="true"
              >
                <Icon className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                  {label}
                </p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  {description}
                </p>
              </div>
            </button>
          ))}
        </Grid>
      </CardContent>
    </Card>
  )
}
