import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  IndianRupee,
  MoreHorizontal,
  Plus,
  RotateCcw,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dropdown,
  EmptyState,
  Input,
  LoadingBlock,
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
} from '../components/common/index.ts'
import { Grid, PageHeader } from '../components/layout/index.ts'
import { useToast } from '../hooks/useToast.ts'
import { ApiClientError } from '../services/api.ts'
import { listBusinessAppointments } from '../services/bookingApi.ts'
import {
  listPayments,
  recordOfflinePayment,
  updatePaymentStatus,
} from '../services/paymentApi.ts'
import type { BookingRecord } from '../types/booking.ts'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  type PaymentMethod,
  type PaymentRecord,
  type PaymentRecordStatus,
  type PaymentStats,
} from '../types/payment.ts'

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
}

export function PaymentsPage() {
  const { addToast } = useToast()

  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [stats, setStats] = useState<PaymentStats>({
    totalRevenue: 0,
    paidAmount: 0,
    pendingPayments: 0,
    refundedAmount: 0,
    currency: 'INR',
  })

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [methodFilter, setMethodFilter] = useState('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [page, setPage] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const [viewing, setViewing] = useState<PaymentRecord | null>(null)
  const [confirmPaidTarget, setConfirmPaidTarget] = useState<PaymentRecord | null>(null)
  const [confirmingPaid, setConfirmingPaid] = useState(false)
  const [offlineOpen, setOfflineOpen] = useState(false)
  const [unpaidAppointments, setUnpaidAppointments] = useState<BookingRecord[]>([])
  const [selectedApptId, setSelectedApptId] = useState('')
  const [offlineMethod, setOfflineMethod] = useState<PaymentMethod>('cash')
  const [offlineStatus, setOfflineStatus] = useState<'paid' | 'pending'>('paid')
  const [offlineRef, setOfflineRef] = useState('')
  const [offlineNotes, setOfflineNotes] = useState('')
  const [submittingOffline, setSubmittingOffline] = useState(false)

  const reload = useCallback(() => setRefreshTick((t) => t + 1), [])

  useEffect(() => {
    let mounted = true
    listPayments({
      search,
      status: statusFilter,
      method: methodFilter,
      startDate,
      endDate,
      page,
      limit: 10,
    })
      .then((res) => {
        if (!mounted) return
        setPayments(res.data.payments)
        setStats(res.data.stats)
        setTotalItems(res.data.pagination.totalItems)
        setTotalPages(res.data.pagination.totalPages)
        setError(null)
      })
      .catch((err: unknown) => {
        if (mounted) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'Failed to load payments.',
          )
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [search, statusFilter, methodFilter, startDate, endDate, page, refreshTick])

  const openOfflineModal = async () => {
    setOfflineOpen(true)
    try {
      const res = await listBusinessAppointments({ limit: 50 })
      const eligible = res.data.appointments.filter(
        (a) =>
          a.paymentStatus !== 'paid' &&
          a.status !== 'cancelled' &&
          a.status !== 'rejected',
      )
      setUnpaidAppointments(eligible)
      setSelectedApptId(eligible[0]?.id ?? '')
    } catch {
      setUnpaidAppointments([])
    }
  }

  const handleRecordOffline = async () => {
    if (!selectedApptId) return
    setSubmittingOffline(true)
    try {
      const res = await recordOfflinePayment({
        appointmentId: selectedApptId,
        paymentMethod: offlineMethod,
        paymentStatus: offlineStatus,
        ...(offlineRef.trim() ? { transactionReference: offlineRef.trim() } : {}),
        notes: offlineNotes,
      })
      addToast({
        variant: 'success',
        title: 'Payment recorded',
        description: `${res.data.payment.transactionId} · Invoice ${res.data.invoice.invoiceNumber} generated.`,
      })
      setOfflineOpen(false)
      setOfflineRef('')
      setOfflineNotes('')
      reload()
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Failed to record payment',
        description:
          err instanceof ApiClientError ? err.message : 'Unable to save payment.',
      })
    } finally {
      setSubmittingOffline(false)
    }
  }

  const handleStatusUpdate = async (
    payment: PaymentRecord,
    nextStatus: PaymentRecordStatus,
  ) => {
    if (nextStatus === 'paid' && !confirmPaidTarget) {
      setConfirmPaidTarget(payment)
      return
    }
    try {
      setConfirmingPaid(true)
      await updatePaymentStatus(payment.id, { paymentStatus: nextStatus })
      addToast({
        variant: 'success',
        title: `Payment marked ${nextStatus}`,
      })
      setConfirmPaidTarget(null)
      reload()
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Update failed',
        description:
          err instanceof ApiClientError ? err.message : 'Unable to update status.',
      })
    } finally {
      setConfirmingPaid(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description="Track revenue, record offline payments, and monitor transaction statuses."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => void openOfflineModal()}
          >
            Record Offline Payment
          </Button>
        }
      />

      {/* Stats */}
      <Grid cols={4} gap="md">
        {[
          {
            label: 'Total Revenue',
            value: formatInr(stats.totalRevenue),
            icon: IndianRupee,
            iconBg: 'bg-primary-soft text-primary',
          },
          {
            label: 'Paid Amount',
            value: formatInr(stats.paidAmount),
            icon: CheckCircle2,
            iconBg: 'bg-success-soft text-success-text',
          },
          {
            label: 'Pending Payments',
            value: formatInr(stats.pendingPayments),
            icon: Clock,
            iconBg: 'bg-warning-soft text-warning-text',
          },
          {
            label: 'Refunded Amount',
            value: formatInr(stats.refundedAmount),
            icon: RotateCcw,
            iconBg: 'bg-surface-subtle text-text-secondary',
          },
        ].map(({ label, value, icon: Icon, iconBg }) => (
          <Card key={label}>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-text-secondary">{label}</p>
                <p className="mt-1.5 text-xl font-bold text-foreground tabular-nums">
                  {value}
                </p>
              </div>
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconBg}`}
              >
                <Icon className="h-5 w-5" />
              </span>
            </CardContent>
          </Card>
        ))}
      </Grid>

      <Card>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <SearchInput
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              onClear={() => {
                setSearch('')
                setPage(1)
              }}
              placeholder="Search customer or TXN ID..."
            />
            <Select
              aria-label="Filter by payment status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              options={[
                { value: 'all', label: 'All statuses' },
                { value: 'paid', label: 'Paid' },
                { value: 'pending', label: 'Pending' },
                { value: 'failed', label: 'Failed' },
                { value: 'refunded', label: 'Refunded' },
              ]}
            />
            <Select
              aria-label="Filter by payment method"
              value={methodFilter}
              onChange={(e) => {
                setMethodFilter(e.target.value)
                setPage(1)
              }}
              options={[
                { value: 'all', label: 'All methods' },
                { value: 'cash', label: 'Cash' },
                { value: 'upi_manual', label: 'UPI (Manual)' },
                { value: 'bank_transfer', label: 'Bank Transfer' },
                { value: 'other', label: 'Other' },
              ]}
            />
            <Input
              aria-label="Start date"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value)
                setPage(1)
              }}
            />
            <Input
              aria-label="End date"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value)
                setPage(1)
              }}
            />
          </div>

          {loading ? (
            <LoadingBlock title="Loading payments..." />
          ) : error ? (
            <div
              role="alert"
              className="flex items-center justify-between rounded-xl border border-danger-border bg-danger-soft p-4 text-sm text-danger-text"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                {error}
              </span>
              <Button variant="outline" size="sm" onClick={reload}>
                Retry
              </Button>
            </div>
          ) : payments.length === 0 ? (
            <EmptyState
              icon={<CreditCard className="h-6 w-6" />}
              title="No payment records yet"
              description="Record an offline payment for an appointment to start tracking revenue and invoices."
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Transaction ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Appointment</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((p) => {
                    const meta = PAYMENT_STATUS_META[p.paymentStatus]
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono text-xs font-semibold text-foreground">
                          {p.transactionId}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-foreground">
                            {p.customerSnapshot.fullName}
                          </p>
                          <p className="text-xs text-text-secondary">
                            {p.customerSnapshot.email}
                          </p>
                        </TableCell>
                        <TableCell className="text-text-secondary">
                          <p>{p.appointmentSnapshot.serviceName}</p>
                          <p className="text-xs">
                            {p.appointmentSnapshot.appointmentDate} ·{' '}
                            {p.appointmentSnapshot.startTime}
                          </p>
                        </TableCell>
                        <TableCell className="font-semibold text-foreground tabular-nums">
                          {formatInr(p.amount)}
                        </TableCell>
                        <TableCell className="text-text-secondary">
                          {PAYMENT_METHOD_LABELS[p.paymentMethod]}
                        </TableCell>
                        <TableCell>
                          <Badge variant={meta.variant} size="sm" dot>
                            {meta.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-text-secondary whitespace-nowrap">
                          {new Date(p.paidAt ?? p.createdAt).toLocaleDateString('en-IN')}
                        </TableCell>
                        <TableCell className="text-right">
                          <Dropdown
                            label={`Actions for ${p.transactionId}`}
                            trigger={
                              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-subtle hover:text-foreground">
                                <MoreHorizontal className="h-4 w-4" />
                              </span>
                            }
                            items={[
                              {
                                id: 'view',
                                label: 'View Details',
                                icon: <Eye className="h-4 w-4" />,
                                onSelect: () => setViewing(p),
                              },
                              {
                                id: 'mark-paid',
                                label: 'Mark Paid',
                                icon: <CheckCircle2 className="h-4 w-4" />,
                                onSelect: () => void handleStatusUpdate(p, 'paid'),
                              },
                              {
                                id: 'mark-failed',
                                label: 'Mark Failed',
                                icon: <AlertCircle className="h-4 w-4" />,
                                danger: true,
                                onSelect: () => void handleStatusUpdate(p, 'failed'),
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
                currentPage={page}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={10}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Record Offline Payment Modal */}
      <Modal
        open={offlineOpen}
        onClose={() => !submittingOffline && setOfflineOpen(false)}
        title="Record Offline Payment"
        description="Amount is automatically calculated from the appointment's trusted service price."
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setOfflineOpen(false)}
              disabled={submittingOffline}
            >
              Cancel
            </Button>
            <Button
              loading={submittingOffline}
              disabled={!selectedApptId}
              onClick={() => void handleRecordOffline()}
            >
              Save Payment
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Select Appointment"
            value={selectedApptId}
            onChange={(e) => setSelectedApptId(e.target.value)}
            options={
              unpaidAppointments.length === 0
                ? [{ value: '', label: 'No unpaid appointments available' }]
                : unpaidAppointments.map((a) => ({
                    value: a.id,
                    label: `${a.customerDetails.fullName} — ${a.serviceSnapshot.name} (${formatInr(a.priceSnapshot.amount)})`,
                  }))
            }
          />
          <Select
            label="Payment Method"
            value={offlineMethod}
            onChange={(e) => setOfflineMethod(e.target.value as PaymentMethod)}
            options={[
              { value: 'cash', label: 'Cash' },
              { value: 'upi_manual', label: 'UPI (Manual)' },
              { value: 'bank_transfer', label: 'Bank Transfer' },
              { value: 'other', label: 'Other' },
            ]}
          />
          <Select
            label="Payment Status"
            value={offlineStatus}
            onChange={(e) =>
              setOfflineStatus(e.target.value as 'paid' | 'pending')
            }
            options={[
              { value: 'paid', label: 'Paid' },
              { value: 'pending', label: 'Pending' },
            ]}
          />
          <Input
            label="Transaction Reference (optional)"
            placeholder="e.g. UPI Ref / Bank UTR"
            value={offlineRef}
            onChange={(e) => setOfflineRef(e.target.value)}
          />
          <Input
            label="Notes (optional)"
            placeholder="Receipt or reference note..."
            value={offlineNotes}
            onChange={(e) => setOfflineNotes(e.target.value)}
          />
        </div>
      </Modal>

      {/* Payment Details Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title="Payment Details"
        footer={
          <Button variant="outline" onClick={() => setViewing(null)}>
            Close
          </Button>
        }
      >
        {viewing && (
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-text-muted">Transaction ID</dt>
              <dd className="font-mono font-semibold text-foreground">
                {viewing.transactionId}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Amount</dt>
              <dd className="font-bold text-foreground">
                {formatInr(viewing.amount)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Customer</dt>
              <dd className="font-medium text-foreground">
                {viewing.customerSnapshot.fullName}
              </dd>
              <dd className="text-xs text-text-secondary">
                {viewing.customerSnapshot.email}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Appointment</dt>
              <dd className="font-medium text-foreground">
                {viewing.appointmentSnapshot.serviceName}
              </dd>
              <dd className="text-xs text-text-secondary">
                {viewing.appointmentSnapshot.appointmentDate} ·{' '}
                {viewing.appointmentSnapshot.startTime}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Method</dt>
              <dd className="font-medium text-foreground">
                {PAYMENT_METHOD_LABELS[viewing.paymentMethod]}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Status</dt>
              <dd className="mt-1">
                <Badge
                  variant={PAYMENT_STATUS_META[viewing.paymentStatus].variant}
                  size="sm"
                  dot
                >
                  {PAYMENT_STATUS_META[viewing.paymentStatus].label}
                </Badge>
              </dd>
            </div>
            {viewing.transactionReference && (
              <div>
                <dt className="text-xs text-text-muted">Transaction Reference</dt>
                <dd className="font-mono text-foreground">
                  {viewing.transactionReference}
                </dd>
              </div>
            )}
            {viewing.notes && (
              <div className="col-span-2">
                <dt className="text-xs text-text-muted">Notes</dt>
                <dd className="text-foreground">{viewing.notes}</dd>
              </div>
            )}
          </dl>
        )}
      </Modal>

      {/* Confirm Mark Paid Modal */}
      <Modal
        open={Boolean(confirmPaidTarget)}
        onClose={() => setConfirmPaidTarget(null)}
        title="Confirm Payment as Paid"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setConfirmPaidTarget(null)}
              disabled={confirmingPaid}
            >
              Cancel
            </Button>
            <Button
              onClick={() =>
                confirmPaidTarget && void handleStatusUpdate(confirmPaidTarget, 'paid')
              }
              loading={confirmingPaid}
            >
              Confirm Paid
            </Button>
          </>
        }
      >
        {confirmPaidTarget && (
          <p className="text-sm text-text-secondary">
            Mark payment <strong className="font-mono text-foreground">{confirmPaidTarget.transactionId}</strong>{' '}
            for <strong className="text-foreground">{confirmPaidTarget.customerSnapshot.fullName}</strong>{' '}
            ({formatInr(confirmPaidTarget.amount)}) as <strong className="text-foreground">Paid</strong>?
            This will also update the linked appointment and invoice status.
          </p>
        )}
      </Modal>
    </div>
  )
}
