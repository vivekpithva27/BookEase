import { BarChart3 } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { AppointmentStatus, DashboardCharts } from '../../types/dashboard.ts'
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from '../common/index.ts'
import { Grid } from '../layout/index.ts'

export interface AnalyticsSectionProps {
  charts: DashboardCharts
  isDemo: boolean
}

const STATUS_COLORS: Record<AppointmentStatus, string> = {
  confirmed: '#4F46E5',
  completed: '#16A34A',
  pending: '#F59E0B',
  cancelled: '#DC2626',
  rejected: '#991B1B',
}

function ChartEmpty({ title }: { title: string }) {
  return (
    <EmptyState
      icon={<BarChart3 className="h-5 w-5" />}
      title={`No ${title.toLowerCase()} data yet`}
      description="Live chart data will appear once records are created, or enable Demo Preview to inspect the charts."
      className="h-64 py-6"
    />
  )
}

export function AnalyticsSection({ charts, isDemo }: AnalyticsSectionProps) {
  return (
    <Grid cols={2} gap="md">
      {/* 1. Appointment Trends */}
      <Card>
        <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Appointment Trends</CardTitle>
            <CardDescription>Daily booking volume across the week.</CardDescription>
          </div>
          {isDemo && (
            <Badge variant="secondary" size="sm">
              Demo Data
            </Badge>
          )}
        </CardHeader>
        <CardContent>
          {charts.appointmentTrends.length === 0 ? (
            <ChartEmpty title="Appointment Trends" />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={charts.appointmentTrends}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="beAppointmentsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--be-border)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: 'var(--be-text-secondary)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: 'var(--be-text-secondary)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--be-surface-elevated)',
                      borderColor: 'var(--be-border)',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                      color: 'var(--be-foreground)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    name="Appointments"
                    stroke="#4F46E5"
                    strokeWidth={2.25}
                    fill="url(#beAppointmentsFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. Monthly Revenue */}
      <Card>
        <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Monthly Revenue</CardTitle>
            <CardDescription>Successful payment totals by month (INR).</CardDescription>
          </div>
          {isDemo && (
            <Badge variant="secondary" size="sm">
              Demo Data
            </Badge>
          )}
        </CardHeader>
        <CardContent>
          {charts.monthlyRevenue.length === 0 ? (
            <ChartEmpty title="Monthly Revenue" />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={charts.monthlyRevenue}
                  margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--be-border)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: 'var(--be-text-secondary)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: 'var(--be-text-secondary)' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    formatter={(value) => [
                      `₹${Number(value ?? 0).toLocaleString('en-IN')}`,
                      'Revenue',
                    ]}
                    contentStyle={{
                      backgroundColor: 'var(--be-surface-elevated)',
                      borderColor: 'var(--be-border)',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                      color: 'var(--be-foreground)',
                    }}
                  />
                  <Bar
                    dataKey="value"
                    name="Revenue"
                    fill="#7C3AED"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. Booking Status Distribution */}
      <Card>
        <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Booking Status Distribution</CardTitle>
            <CardDescription>Breakdown across pending, confirmed, completed, and cancelled.</CardDescription>
          </div>
          {isDemo && (
            <Badge variant="secondary" size="sm">
              Demo Data
            </Badge>
          )}
        </CardHeader>
        <CardContent>
          {charts.bookingStatusDistribution.length === 0 ? (
            <ChartEmpty title="Booking Status" />
          ) : (
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <div className="h-56 w-full sm:w-1/2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.bookingStatusDistribution}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {charts.bookingStatusDistribution.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLORS[entry.status]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--be-surface-elevated)',
                        borderColor: 'var(--be-border)',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                        color: 'var(--be-foreground)',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-full space-y-2.5 sm:w-1/2">
                {charts.bookingStatusDistribution.map((item) => (
                  <li
                    key={item.status}
                    className="flex items-center justify-between rounded-lg border border-border bg-background/60 px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2 font-medium text-foreground">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: STATUS_COLORS[item.status] }}
                        aria-hidden="true"
                      />
                      {item.label}
                    </span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {item.count}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. Customer Growth */}
      <Card>
        <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Customer Growth</CardTitle>
            <CardDescription>Cumulative active customers over time.</CardDescription>
          </div>
          {isDemo && (
            <Badge variant="secondary" size="sm">
              Demo Data
            </Badge>
          )}
        </CardHeader>
        <CardContent>
          {charts.customerGrowth.length === 0 ? (
            <ChartEmpty title="Customer Growth" />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={charts.customerGrowth}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--be-border)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: 'var(--be-text-secondary)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: 'var(--be-text-secondary)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--be-surface-elevated)',
                      borderColor: 'var(--be-border)',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                      color: 'var(--be-foreground)',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="Customers"
                    stroke="#4F46E5"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#4F46E5' }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </Grid>
  )
}
