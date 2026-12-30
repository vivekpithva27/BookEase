import {
  AlertCircle,
  Download,
  Eye,
  FileText,
  Plus,
  Printer,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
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
import { PageHeader } from '../components/layout/index.ts'
import { useToast } from '../hooks/useToast.ts'
import { ApiClientError } from '../services/api.ts'
import { listBusinessAppointments } from '../services/bookingApi.ts'
import {
  createInvoice,
  getInvoicePdfUrl,
  listInvoices,
} from '../services/paymentApi.ts'
import type { BookingRecord } from '../types/booking.ts'
import {
  PAYMENT_METHOD_LABELS,
  type InvoiceRecord,
  type InvoiceStatus,
} from '../types/payment.ts'

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
}

const INVOICE_STATUS_META: Record<
  InvoiceStatus,
  { label: string; variant: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' }
> = {
  draft: { label: 'Draft', variant: 'neutral' },
  issued: { label: 'Issued', variant: 'primary' },
  paid: { label: 'Paid', variant: 'success' },
  partially_paid: { label: 'Partially Paid', variant: 'warning' },
  overdue: { label: 'Overdue', variant: 'danger' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
}

export function InvoicesPage() {
  const { addToast } = useToast()

  const [invoices, setInvoices] = useState<InvoiceRecord[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [appointments, setAppointments] = useState<BookingRecord[]>([])
  const [selectedApptId, setSelectedApptId] = useState('')
  const [discount, setDiscount] = useState('0')
  const [creating, setCreating] = useState(false)

  const reload = useCallback(() => setRefreshTick((t) => t + 1), [])

  useEffect(() => {
    let mounted = true
    listInvoices({ search, status: statusFilter, page, limit: 10 })
      .then((res) => {
        if (!mounted) return
        setInvoices(res.data.invoices)
        setTotalItems(res.data.pagination.totalItems)
        setTotalPages(res.data.pagination.totalPages)
        setError(null)
      })
      .catch((err: unknown) => {
        if (mounted) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'Failed to load invoices.',
          )
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [search, statusFilter, page, refreshTick])

  const openCreateModal = async () => {
    setCreateOpen(true)
    try {
      const res = await listBusinessAppointments({ limit: 50 })
      setAppointments(res.data.appointments)
      setSelectedApptId(res.data.appointments[0]?.id ?? '')
    } catch {
      setAppointments([])
    }
  }

  const handleGenerateInvoice = async () => {
    if (!selectedApptId) return
    setCreating(true)
    try {
      const res = await createInvoice({
        appointmentId: selectedApptId,
        discount: Number(discount) || 0,
      })
      addToast({
        variant: 'success',
        title: `Invoice ${res.data.invoice.invoiceNumber} ready`,
      })
      setCreateOpen(false)
      reload()
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Invoice generation failed',
        description:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to generate invoice.',
      })
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices"
        description="Generate, preview, print, and download PDF invoices for appointments."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => void openCreateModal()}
          >
            Generate Invoice
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
              placeholder="Search invoice # or customer..."
              wrapperClassName="sm:max-w-xs"
            />
            <Select
              aria-label="Filter by invoice status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              wrapperClassName="sm:w-44"
              options={[
                { value: 'all', label: 'All statuses' },
                { value: 'issued', label: 'Issued' },
                { value: 'paid', label: 'Paid' },
                { value: 'partially_paid', label: 'Partially Paid' },
                { value: 'overdue', label: 'Overdue' },
                { value: 'cancelled', label: 'Cancelled' },
              ]}
            />
          </div>

          {loading ? (
            <LoadingBlock title="Loading invoices..." />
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
          ) : invoices.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              title="No invoices generated yet"
              description="Invoices are automatically created when recording offline payments, or you can generate one for any appointment."
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Balance Due</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Issued</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((inv) => {
                    const meta = INVOICE_STATUS_META[inv.status]
                    return (
                      <TableRow key={inv.id}>
                        <TableCell className="font-mono text-xs font-semibold text-foreground">
                          {inv.invoiceNumber}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-foreground">
                            {inv.customerSnapshot.fullName}
                          </p>
                          <p className="text-xs text-text-secondary">
                            {inv.customerSnapshot.email}
                          </p>
                        </TableCell>
                        <TableCell className="font-semibold text-foreground tabular-nums">
                          {formatInr(inv.totalAmount)}
                        </TableCell>
                        <TableCell className="text-text-secondary tabular-nums">
                          {formatInr(inv.balanceDue)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={meta.variant} size="sm" dot>
                            {meta.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-text-secondary whitespace-nowrap">
                          {new Date(inv.issuedAt).toLocaleDateString('en-IN')}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              leftIcon={<Eye className="h-3.5 w-3.5" />}
                              onClick={() => setPreviewInvoice(inv)}
                            >
                              View
                            </Button>
                            <a
                              href={getInvoicePdfUrl(inv.id)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:bg-surface-subtle"
                            >
                              <Download className="h-3.5 w-3.5" />
                              PDF
                            </a>
                          </div>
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

      {/* Generate Invoice Modal */}
      <Modal
        open={createOpen}
        onClose={() => !creating && setCreateOpen(false)}
        title="Generate Invoice"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setCreateOpen(false)}
              disabled={creating}
            >
              Cancel
            </Button>
            <Button
              loading={creating}
              disabled={!selectedApptId}
              onClick={() => void handleGenerateInvoice()}
            >
              Generate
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
              appointments.length === 0
                ? [{ value: '', label: 'No appointments found' }]
                : appointments.map((a) => ({
                    value: a.id,
                    label: `${a.customerDetails.fullName} — ${a.serviceSnapshot.name} (${formatInr(a.priceSnapshot.amount)})`,
                  }))
            }
          />
          <Input
            label="Discount (INR)"
            type="number"
            min={0}
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
          />
        </div>
      </Modal>

      {/* Invoice Preview Modal */}
      <Modal
        open={Boolean(previewInvoice)}
        onClose={() => setPreviewInvoice(null)}
        size="lg"
        title={
          previewInvoice
            ? `Invoice ${previewInvoice.invoiceNumber}`
            : 'Invoice Preview'
        }
        footer={
          previewInvoice && (
            <>
              <Button
                variant="outline"
                leftIcon={<Printer className="h-4 w-4" />}
                onClick={() => window.print()}
              >
                Print
              </Button>
              <a
                href={getInvoicePdfUrl(previewInvoice.id)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9.5 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </a>
            </>
          )
        }
      >
        {previewInvoice && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="text-lg font-bold text-primary">
                  {previewInvoice.businessSnapshot.businessName}
                </p>
                {previewInvoice.businessSnapshot.location && (
                  <p className="text-xs text-text-secondary">
                    {previewInvoice.businessSnapshot.location}
                  </p>
                )}
                {previewInvoice.businessSnapshot.email && (
                  <p className="text-xs text-text-secondary">
                    {previewInvoice.businessSnapshot.email}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="font-mono text-sm font-bold text-foreground">
                  {previewInvoice.invoiceNumber}
                </p>
                <p className="text-xs text-text-secondary">
                  Issued: {new Date(previewInvoice.issuedAt).toLocaleDateString('en-IN')}
                </p>
                <p className="text-xs text-text-secondary">
                  Due: {new Date(previewInvoice.dueDate).toLocaleDateString('en-IN')}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase text-text-muted">
                Billed To
              </p>
              <p className="mt-1 font-semibold text-foreground">
                {previewInvoice.customerSnapshot.fullName}
              </p>
              <p className="text-xs text-text-secondary">
                {previewInvoice.customerSnapshot.email}
                {previewInvoice.customerSnapshot.phone
                  ? ` · ${previewInvoice.customerSnapshot.phone}`
                  : ''}
              </p>
            </div>

            <div className="rounded-xl border border-border">
              {previewInvoice.lineItems.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div>
                    <p className="font-medium text-foreground">{item.description}</p>
                    <p className="text-xs text-text-secondary">
                      {item.appointmentDate} · {item.startTime} (Qty {item.quantity})
                    </p>
                  </div>
                  <p className="font-semibold text-foreground tabular-nums">
                    {formatInr(item.total)}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 border-t border-border pt-4 text-right text-sm">
              <p className="text-text-secondary">
                Subtotal: {formatInr(previewInvoice.subtotal)}
              </p>
              {previewInvoice.discount > 0 && (
                <p className="text-text-secondary">
                  Discount: -{formatInr(previewInvoice.discount)}
                </p>
              )}
              <p className="text-base font-bold text-foreground">
                Total: {formatInr(previewInvoice.totalAmount)}
              </p>
              <p className="text-xs text-success-text">
                Amount Paid: {formatInr(previewInvoice.amountPaid)}
              </p>
              <p className="text-xs font-semibold text-foreground">
                Balance Due: {formatInr(previewInvoice.balanceDue)}
              </p>
              {previewInvoice.paymentMethod && (
                <p className="text-xs text-text-muted">
                  Method: {PAYMENT_METHOD_LABELS[previewInvoice.paymentMethod]}
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
