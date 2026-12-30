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
  UserPlus,
  Users,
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
import { ManageServicesModal } from '../components/staff/ManageServicesModal.tsx'
import { StaffFormModal } from '../components/staff/StaffFormModal.tsx'
import { useToast } from '../hooks/useToast.ts'
import { ApiClientError } from '../services/api.ts'
import { listServices } from '../services/serviceApi.ts'
import {
  createStaff,
  deleteStaff,
  listStaff,
  updateStaff,
  updateStaffStatus,
} from '../services/staffApi.ts'
import type { ServiceItem } from '../types/service.ts'
import type {
  StaffMember,
  StaffPayload,
  StaffStats,
  StaffStatus,
} from '../types/staff.ts'

export interface StaffPageProps {
  onViewProfile: (staffId: string) => void
}

const PAGE_SIZE = 8

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ST'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function StaffPage({ onViewProfile }: StaffPageProps) {
  const { addToast } = useToast()

  const [staffList, setStaffList] = useState<StaffMember[]>([])
  const [stats, setStats] = useState<StaffStats>({
    total: 0,
    active: 0,
    inactive: 0,
  })
  const [roles, setRoles] = useState<string[]>([])
  const [availableServices, setAvailableServices] = useState<ServiceItem[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | StaffStatus>('all')
  const [page, setPage] = useState(1)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null)
  const [managingServicesFor, setManagingServicesFor] =
    useState<StaffMember | null>(null)
  const [removingStaff, setRemovingStaff] = useState<StaffMember | null>(null)
  const [removingBusy, setRemovingBusy] = useState(false)

  const triggerReload = useCallback(() => {
    setRefreshTick((t) => t + 1)
  }, [])

  useEffect(() => {
    let mounted = true
    listServices({ limit: 50 })
      .then((res) => {
        if (mounted) setAvailableServices(res.data.services)
      })
      .catch(() => {
        // Non-blocking if services haven't been created yet
      })
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    let mounted = true
    listStaff({
      search,
      role: roleFilter,
      status: statusFilter,
      page,
      limit: PAGE_SIZE,
    })
      .then((res) => {
        if (!mounted) return
        setStaffList(res.data.staff)
        setStats(res.data.stats)
        setRoles(res.data.roles)
        setTotalItems(res.data.pagination.totalItems)
        setTotalPages(res.data.pagination.totalPages)
        setError(null)
      })
      .catch((err: unknown) => {
        if (!mounted) return
        const msg =
          err instanceof ApiClientError ? err.message : 'Failed to load staff.'
        setError(msg)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [search, roleFilter, statusFilter, page, refreshTick])

  const openCreateModal = () => {
    setEditingStaff(null)
    setFormOpen(true)
  }

  const openEditModal = (member: StaffMember) => {
    setEditingStaff(member)
    setFormOpen(true)
  }

  const handleSaveStaff = async (payload: StaffPayload) => {
    if (editingStaff) {
      await updateStaff(editingStaff.id, payload)
      addToast({
        variant: 'success',
        title: 'Staff member updated',
        description: `"${payload.fullName}" has been updated.`,
      })
    } else {
      const res = await createStaff(payload)
      addToast({
        variant: 'success',
        title: 'Staff member added',
        description: res.message,
      })
      setPage(1)
    }
    triggerReload()
  }

  const handleSaveAssignedServices = async (
    member: StaffMember,
    serviceIds: string[],
  ) => {
    await updateStaff(member.id, {
      fullName: member.fullName,
      email: member.email,
      phone: member.phone,
      profileImage: member.profileImage,
      jobTitle: member.jobTitle,
      description: member.description,
      assignedServices: serviceIds,
      status: member.status,
    })
    addToast({
      variant: 'success',
      title: 'Services updated',
      description: `Updated service assignments for ${member.fullName}.`,
    })
    triggerReload()
  }

  const handleToggleStatus = async (member: StaffMember) => {
    const nextStatus: StaffStatus =
      member.status === 'active' ? 'inactive' : 'active'
    try {
      await updateStaffStatus(member.id, nextStatus)
      addToast({
        variant: 'success',
        title: `Staff member ${nextStatus === 'active' ? 'activated' : 'deactivated'}`,
        description: `"${member.fullName}" is now ${nextStatus}.`,
      })
      triggerReload()
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Status update failed',
        description:
          err instanceof ApiClientError ? err.message : 'Unable to update status.',
      })
    }
  }

  const handleConfirmRemove = async () => {
    if (!removingStaff) return
    setRemovingBusy(true)
    try {
      const res = await deleteStaff(removingStaff.id)
      addToast({
        variant: res.data.action === 'archived' ? 'warning' : 'success',
        title:
          res.data.action === 'archived'
            ? 'Staff member archived'
            : 'Staff member removed',
        description: res.message,
      })
      setRemovingStaff(null)
      triggerReload()
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Remove failed',
        description:
          err instanceof ApiClientError ? err.message : 'Unable to remove staff.',
      })
    } finally {
      setRemovingBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Management"
        description="Manage your team and their availability."
        actions={
          <Button
            leftIcon={<UserPlus className="h-4 w-4" />}
            onClick={openCreateModal}
          >
            Add Staff Member
          </Button>
        }
      />

      {/* Statistics Cards */}
      <Grid cols={3} gap="md">
        {[
          {
            label: 'Total Staff',
            value: stats.total,
            icon: Users,
            iconBg: 'bg-primary-soft text-primary',
          },
          {
            label: 'Active Staff',
            value: stats.active,
            icon: CheckCircle2,
            iconBg: 'bg-success-soft text-success-text',
          },
          {
            label: 'Inactive Staff',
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
              placeholder="Search name, email, phone, title..."
              wrapperClassName="sm:max-w-xs"
            />
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <Select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value)
                  setPage(1)
                }}
                wrapperClassName="sm:w-44"
                options={[
                  { value: 'all', label: 'All job titles' },
                  ...roles.map((r) => ({ value: r, label: r })),
                ]}
              />
              <Select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'all' | StaffStatus)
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
            <LoadingBlock title="Loading staff members..." />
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
          ) : staffList.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title={
                search || roleFilter !== 'all' || statusFilter !== 'all'
                  ? 'No matching staff members'
                  : 'No staff members added yet'
              }
              description={
                search || roleFilter !== 'all' || statusFilter !== 'all'
                  ? 'Try adjusting your search or filter criteria.'
                  : 'Add your first team member to assign services and configure weekly working hours.'
              }
              action={
                search || roleFilter !== 'all' || statusFilter !== 'all' ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearch('')
                      setRoleFilter('all')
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
                    Add Staff Member
                  </Button>
                )
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Staff Member</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Job Title</TableHead>
                    <TableHead>Assigned Services</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staffList.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {member.profileImage ? (
                            <img
                              src={member.profileImage}
                              alt={member.fullName}
                              className="h-10 w-10 shrink-0 rounded-full border border-border object-cover"
                            />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary text-xs font-semibold text-white">
                              {getInitials(member.fullName)}
                            </span>
                          )}
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onViewProfile(member.id)}
                              className="cursor-pointer truncate font-medium text-foreground hover:text-primary"
                            >
                              {member.fullName}
                            </button>
                            <p className="truncate text-xs text-text-secondary">
                              {member.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-text-secondary whitespace-nowrap">
                        {member.phone || '—'}
                      </TableCell>
                      <TableCell className="text-text-secondary">
                        {member.jobTitle || 'Team Member'}
                      </TableCell>
                      <TableCell>
                        {member.assignedServices.length === 0 ? (
                          <span className="text-xs text-text-muted">None</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {member.assignedServices.slice(0, 2).map((svc) => (
                              <Badge key={svc.id} variant="neutral" size="sm">
                                {svc.name}
                              </Badge>
                            ))}
                            {member.assignedServices.length > 2 && (
                              <Badge variant="primary" size="sm">
                                +{member.assignedServices.length - 2}
                              </Badge>
                            )}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={member.status === 'active' ? 'success' : 'neutral'}
                          size="sm"
                          dot
                        >
                          {member.status === 'active' ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-text-secondary whitespace-nowrap">
                        {new Date(member.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <Dropdown
                          label={`Actions for ${member.fullName}`}
                          trigger={
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-subtle hover:text-foreground">
                              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                            </span>
                          }
                          items={[
                            {
                              id: 'profile',
                              label: 'View Profile',
                              icon: <Eye className="h-4 w-4" />,
                              onSelect: () => onViewProfile(member.id),
                            },
                            {
                              id: 'edit',
                              label: 'Edit Staff',
                              icon: <Edit3 className="h-4 w-4" />,
                              onSelect: () => openEditModal(member),
                            },
                            {
                              id: 'services',
                              label: 'Manage Services',
                              icon: <Briefcase className="h-4 w-4" />,
                              onSelect: () => setManagingServicesFor(member),
                            },
                            {
                              id: 'toggle',
                              label:
                                member.status === 'active'
                                  ? 'Deactivate'
                                  : 'Activate',
                              icon: <Power className="h-4 w-4" />,
                              onSelect: () => {
                                void handleToggleStatus(member)
                              },
                            },
                            {
                              id: 'remove',
                              label: 'Remove Staff',
                              icon: <Trash2 className="h-4 w-4" />,
                              danger: true,
                              dividerBefore: true,
                              onSelect: () => setRemovingStaff(member),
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
        <StaffFormModal
          key={editingStaff?.id ?? 'new'}
          open={formOpen}
          initialStaff={editingStaff}
          availableServices={availableServices}
          onClose={() => setFormOpen(false)}
          onSubmit={handleSaveStaff}
        />
      )}

      {managingServicesFor && (
        <ManageServicesModal
          key={managingServicesFor.id}
          staff={managingServicesFor}
          availableServices={availableServices}
          onClose={() => setManagingServicesFor(null)}
          onSave={handleSaveAssignedServices}
        />
      )}

      <Modal
        open={Boolean(removingStaff)}
        onClose={() => !removingBusy && setRemovingStaff(null)}
        size="sm"
        title="Remove Staff Member"
        description="Please confirm this action."
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setRemovingStaff(null)}
              disabled={removingBusy}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={removingBusy}
              onClick={() => void handleConfirmRemove()}
            >
              Remove Staff
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-text-secondary">
          Are you sure you want to remove{' '}
          <strong className="text-foreground">{removingStaff?.fullName}</strong>?
          If this team member has historical appointment records, they will be
          safely archived instead of permanently deleted.
        </p>
      </Modal>
    </div>
  )
}
