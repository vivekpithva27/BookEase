import { CalendarCheck2, Eye, MoreHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  APPOINTMENT_STATUS_META,
  type AppointmentStatus,
  type UpcomingAppointmentItem,
} from '../../types/dashboard.ts'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dropdown,
  EmptyState,
  Modal,
  Pagination,
  SearchInput,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../common/index.ts'

export interface UpcomingAppointmentsSectionProps {
  appointments: UpcomingAppointmentItem[]
  isDemo: boolean
  globalSearch?: string
}

const PAGE_SIZE = 5

export function UpcomingAppointmentsSection({
  appointments,
  isDemo,
  globalSearch = '',
}: UpcomingAppointmentsSectionProps) {
  const [localSearch, setLocalSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedAppointment, setSelectedAppointment] =
    useState<UpcomingAppointmentItem | null>(null)

  const effectiveQuery = (localSearch || globalSearch).trim().toLowerCase()

  const filtered = useMemo(() => {
    return appointments.filter((item) => {
      const matchesStatus =
        statusFilter === 'all' || item.status === statusFilter
      const matchesQuery =
        !effectiveQuery ||
        item.customerName.toLowerCase().includes(effectiveQuery) ||
        item.serviceName.toLowerCase().includes(effectiveQuery) ||
        item.staffName.toLowerCase().includes(effectiveQuery)
      return matchesStatus && matchesQuery
    })
  }, [appointments, statusFilter, effectiveQuery])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  return (
    <>
      <Card>
        <CardHeader className="gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>Upcoming Appointments</CardTitle>
              <Badge variant={isDemo ? 'secondary' : 'primary'} size="sm">
                {isDemo ? 'Demo Records' : 'Live Database'}
              </Badge>
            </div>
            <CardDescription>
              {isDemo
                ? 'Illustrative sample appointments for layout & table verification.'
                : 'Appointments stored in your BookEase workspace.'}
            </CardDescription>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <SearchInput
              value={localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value)
                setCurrentPage(1)
              }}
              onClear={() => {
                setLocalSearch('')
                setCurrentPage(1)
              }}
              placeholder="Search customer, service, staff..."
              wrapperClassName="sm:w-60"
            />
            <Select
              aria-label="Filter by booking status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | AppointmentStatus)
                setCurrentPage(1)
              }}
              wrapperClassName="sm:w-40"
              options={[
                { value: 'all', label: 'All statuses' },
                { value: 'pending', label: 'Pending' },
                { value: 'confirmed', label: 'Confirmed' },
                { value: 'completed', label: 'Completed' },
                { value: 'cancelled', label: 'Cancelled' },
              ]}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {appointments.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck2 className="h-5 w-5" />}
              title="No upcoming appointments"
              description="Real appointments will appear here once the Appointments module is implemented. You can toggle Demo Preview above to inspect the table."
            />
          ) : pageItems.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck2 className="h-5 w-5" />}
              title="No matching appointments"
              description="Try adjusting your search query or status filter."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setLocalSearch('')
                    setStatusFilter('all')
                    setCurrentPage(1)
                  }}
                >
                  Clear Filters
                </Button>
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Staff Member</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageItems.map((row) => {
                    const statusMeta = APPOINTMENT_STATUS_META[row.status]
                    return (
                      <TableRow key={row.id}>
                        <TableCell className="font-medium text-foreground">
                          {row.customerName}
                        </TableCell>
                        <TableCell className="text-text-secondary">
                          {row.serviceName}
                        </TableCell>
                        <TableCell className="text-text-secondary">
                          {row.staffName}
                        </TableCell>
                        <TableCell className="text-text-secondary tabular-nums whitespace-nowrap">
                          {row.date}
                        </TableCell>
                        <TableCell className="text-text-secondary tabular-nums whitespace-nowrap">
                          {row.time}
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusMeta.variant} size="sm" dot>
                            {statusMeta.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Dropdown
                            label={`Actions for ${row.customerName}`}
                            trigger={
                              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-subtle hover:text-foreground">
                                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                              </span>
                            }
                            items={[
                              {
                                id: 'view',
                                label: 'View details',
                                icon: <Eye className="h-4 w-4" />,
                                onSelect: () => setSelectedAppointment(row),
                              },
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>

              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(selectedAppointment)}
        onClose={() => setSelectedAppointment(null)}
        title="Appointment Details"
        description={
          isDemo
            ? 'Illustrative demo record preview.'
            : 'Appointment details from your workspace.'
        }
        footer={
          <Button variant="outline" onClick={() => setSelectedAppointment(null)}>
            Close
          </Button>
        }
      >
        {selectedAppointment && (
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-text-muted">Customer</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {selectedAppointment.customerName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Service</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {selectedAppointment.serviceName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Staff Member</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {selectedAppointment.staffName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Date &amp; Time</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {selectedAppointment.date} at {selectedAppointment.time}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Status</dt>
              <dd className="mt-1">
                <Badge
                  variant={APPOINTMENT_STATUS_META[selectedAppointment.status].variant}
                  size="sm"
                  dot
                >
                  {APPOINTMENT_STATUS_META[selectedAppointment.status].label}
                </Badge>
              </dd>
            </div>
            {selectedAppointment.amount !== undefined && (
              <div>
                <dt className="text-xs text-text-muted">Amount</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  ₹{selectedAppointment.amount.toLocaleString('en-IN')}
                </dd>
              </div>
            )}
            {selectedAppointment.notes && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-text-muted">Notes</dt>
                <dd className="mt-0.5 text-text-secondary">
                  {selectedAppointment.notes}
                </dd>
              </div>
            )}
          </dl>
        )}
      </Modal>
    </>
  )
}
