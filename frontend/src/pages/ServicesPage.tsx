import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Edit3,
  Eye,
  MoreHorizontal,
  PauseCircle,
  Plus,
  Power,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dropdown,
  EmptyState,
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
import { ServiceDetailsModal } from '../components/services/ServiceDetailsModal.tsx'
import { ServiceFormModal } from '../components/services/ServiceFormModal.tsx'
import { useToast } from '../hooks/useToast.ts'
import { ApiClientError } from '../services/api.ts'
import {
  createService,
  deleteService,
  listServices,
  updateService,
  updateServiceStatus,
} from '../services/serviceApi.ts'
import type {
  ServiceItem,
  ServicePayload,
  ServiceStats,
  ServiceStatus,
} from '../types/service.ts'

const PAGE_SIZE = 8

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function ServicesPage() {
  const { addToast } = useToast()

  const [services, setServices] = useState<ServiceItem[]>([])
  const [stats, setStats] = useState<ServiceStats>({
    total: 0,
    active: 0,
    inactive: 0,
  })
  const [categories, setCategories] = useState<string[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | ServiceStatus>('all')
  const [page, setPage] = useState(1)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editingService, setEditingService] = useState<ServiceItem | null>(null)
  const [viewingService, setViewingService] = useState<ServiceItem | null>(null)
  const [deletingService, setDeletingService] = useState<ServiceItem | null>(null)
  const [deletingBusy, setDeletingBusy] = useState(false)

  const triggerReload = useCallback(() => {
    setRefreshTick((t) => t + 1)
  }, [])

  useEffect(() => {
    let mounted = true
    listServices({
      search,
      category: categoryFilter,
      status: statusFilter,
      page,
      limit: PAGE_SIZE,
    })
      .then((res) => {
        if (!mounted) return
        setServices(res.data.services)
        setStats(res.data.stats)
        setCategories(res.data.categories)
        setTotalItems(res.data.pagination.totalItems)
        setTotalPages(res.data.pagination.totalPages)
        setError(null)
      })
      .catch((err: unknown) => {
        if (!mounted) return
        const msg =
          err instanceof ApiClientError ? err.message : 'Failed to load services.'
        setError(msg)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [search, categoryFilter, statusFilter, page, refreshTick])

  const openCreateModal = () => {
    setEditingService(null)
    setFormOpen(true)
  }

  const openEditModal = (service: ServiceItem) => {
    setEditingService(service)
    setFormOpen(true)
  }

  const handleSaveService = async (payload: ServicePayload) => {
    if (editingService) {
      await updateService(editingService.id, payload)
      addToast({
        variant: 'success',
        title: 'Service updated',
        description: `"${payload.name}" has been updated.`,
      })
    } else {
      await createService(payload)
      addToast({
        variant: 'success',
        title: 'Service created',
        description: `"${payload.name}" was added to your catalog.`,
      })
      setPage(1)
    }
    triggerReload()
  }

  const handleToggleStatus = async (service: ServiceItem) => {
    const nextStatus: ServiceStatus =
      service.status === 'active' ? 'inactive' : 'active'
    try {
      await updateServiceStatus(service.id, nextStatus)
      addToast({
        variant: 'success',
        title: `Service ${nextStatus === 'active' ? 'activated' : 'deactivated'}`,
        description: `"${service.name}" is now ${nextStatus}.`,
      })
      triggerReload()
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Status update failed',
        description:
          err instanceof ApiClientError ? err.message : 'Could not update status.',
      })
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingService) return
    setDeletingBusy(true)
    try {
      const res = await deleteService(deletingService.id)
      addToast({
        variant: res.data.action === 'archived' ? 'warning' : 'success',
        title:
          res.data.action === 'archived'
            ? 'Service archived'
            : 'Service deleted',
        description: res.message,
      })
      setDeletingService(null)
      triggerReload()
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Delete failed',
        description:
          err instanceof ApiClientError ? err.message : 'Unable to delete service.',
      })
    } finally {
      setDeletingBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Service Management"
        description="Manage all services offered by your business."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={openCreateModal}
          >
            Add New Service
          </Button>
        }
      />

      {/* Statistics Cards */}
      <Grid cols={3} gap="md">
        {[
          {
            label: 'Total Services',
            value: stats.total,
            icon: Briefcase,
            iconBg: 'bg-primary-soft text-primary',
          },
          {
            label: 'Active Services',
            value: stats.active,
            icon: CheckCircle2,
            iconBg: 'bg-success-soft text-success-text',
          },
          {
            label: 'Inactive Services',
            value: stats.inactive,
            icon: PauseCircle,
            iconBg: 'bg-warning-soft text-warning-text',
          },
        ].map(({ label, value, icon: Icon, iconBg }) => (
          <Card key={label}>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-text-secondary">{label}</p>
                <p className="mt-1.5 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {value}
                </p>
              </div>
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconBg}`}
                aria-hidden="true"
              >
                <Icon className="h-5 w-5" />
              </span>
            </CardContent>
          </Card>
        ))}
      </Grid>

      {/* Filters & Listing */}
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
              placeholder="Search services..."
              wrapperClassName="sm:max-w-xs"
            />
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <Select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value)
                  setPage(1)
                }}
                wrapperClassName="sm:w-44"
                options={[
                  { value: 'all', label: 'All categories' },
                  ...categories.map((cat) => ({ value: cat, label: cat })),
                ]}
              />
              <Select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'all' | ServiceStatus)
                  setPage(1)
                }}
                wrapperClassName="sm:w-36"
                options={[
                  { value: 'all', label: 'All statuses' },
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' },
                ]}
              />
            </div>
          </div>

          {loading ? (
            <LoadingBlock title="Loading services..." />
          ) : error ? (
            <div
              role="alert"
              className="flex flex-col items-start justify-between gap-3 rounded-xl border border-danger-border bg-danger-soft p-4 text-sm text-danger-text sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
              <Button variant="outline" size="sm" onClick={triggerReload}>
                Retry
              </Button>
            </div>
          ) : services.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="h-6 w-6" />}
              title={
                search || categoryFilter !== 'all' || statusFilter !== 'all'
                  ? 'No matching services'
                  : 'No services created yet'
              }
              description={
                search || categoryFilter !== 'all' || statusFilter !== 'all'
                  ? 'Try clearing your search or filter criteria.'
                  : 'Create your first service to start organizing durations, pricing, and booking rules.'
              }
              action={
                search || categoryFilter !== 'all' || statusFilter !== 'all' ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearch('')
                      setCategoryFilter('all')
                      setStatusFilter('all')
                      setPage(1)
                    }}
                  >
                    Clear Filters
                  </Button>
                ) : (
                  <Button
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={openCreateModal}
                  >
                    Add New Service
                  </Button>
                )
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Service</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {services.map((service) => (
                    <TableRow key={service.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {service.image ? (
                            <img
                              src={service.image}
                              alt={service.name}
                              className="h-10 w-10 shrink-0 rounded-lg border border-border object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle text-text-muted">
                              <Briefcase className="h-4 w-4" aria-hidden="true" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {service.name}
                            </p>
                            {service.description && (
                              <p className="max-w-xs truncate text-xs text-text-secondary">
                                {service.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-text-secondary">
                        {service.category}
                      </TableCell>
                      <TableCell className="text-text-secondary tabular-nums whitespace-nowrap">
                        {service.duration} mins
                      </TableCell>
                      <TableCell className="font-medium text-foreground tabular-nums whitespace-nowrap">
                        {formatCurrency(service.price, service.currency)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={service.status === 'active' ? 'success' : 'neutral'}
                          size="sm"
                          dot
                        >
                          {service.status === 'active' ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-text-secondary whitespace-nowrap">
                        {new Date(service.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <Dropdown
                          label={`Actions for ${service.name}`}
                          trigger={
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-subtle hover:text-foreground">
                              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                            </span>
                          }
                          items={[
                            {
                              id: 'view',
                              label: 'View Details',
                              icon: <Eye className="h-4 w-4" />,
                              onSelect: () => setViewingService(service),
                            },
                            {
                              id: 'edit',
                              label: 'Edit Service',
                              icon: <Edit3 className="h-4 w-4" />,
                              onSelect: () => openEditModal(service),
                            },
                            {
                              id: 'toggle',
                              label:
                                service.status === 'active'
                                  ? 'Deactivate'
                                  : 'Activate',
                              icon: <Power className="h-4 w-4" />,
                              onSelect: () => {
                                void handleToggleStatus(service)
                              },
                            },
                            {
                              id: 'delete',
                              label: 'Delete Service',
                              icon: <Trash2 className="h-4 w-4" />,
                              danger: true,
                              dividerBefore: true,
                              onSelect: () => setDeletingService(service),
                            },
                          ]}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      {formOpen && (
        <ServiceFormModal
          key={editingService?.id ?? 'new'}
          open={formOpen}
          initialService={editingService}
          onClose={() => setFormOpen(false)}
          onSubmit={handleSaveService}
        />
      )}

      <ServiceDetailsModal
        service={viewingService}
        onClose={() => setViewingService(null)}
        onEdit={openEditModal}
      />

      <Modal
        open={Boolean(deletingService)}
        onClose={() => !deletingBusy && setDeletingService(null)}
        size="sm"
        title="Delete Service"
        description="Please confirm this action."
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDeletingService(null)}
              disabled={deletingBusy}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deletingBusy}
              onClick={() => void handleConfirmDelete()}
            >
              Delete Service
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-text-secondary">
          Are you sure you want to delete{' '}
          <strong className="text-foreground">{deletingService?.name}</strong>? If
          this service has existing appointment records, it will be safely archived
          instead of permanently removed.
        </p>
      </Modal>
    </div>
  )
}
