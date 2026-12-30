import { Briefcase, Clock } from 'lucide-react'
import type { ServiceItem } from '../../types/service.ts'
import { Badge, Button, Modal } from '../common/index.ts'

export interface ServiceDetailsModalProps {
  service: ServiceItem | null
  onClose: () => void
  onEdit: (service: ServiceItem) => void
}

function formatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function ServiceDetailsModal({
  service,
  onClose,
  onEdit,
}: ServiceDetailsModalProps) {
  if (!service) return null

  return (
    <Modal
      open={Boolean(service)}
      onClose={onClose}
      size="md"
      title={service.name}
      description={`Category: ${service.category}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            onClick={() => {
              onClose()
              onEdit(service)
            }}
          >
            Edit Service
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-4">
          {service.image ? (
            <img
              src={service.image}
              alt={service.name}
              className="h-16 w-16 shrink-0 rounded-xl border border-border object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-subtle text-text-muted">
              <Briefcase className="h-6 w-6" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0 space-y-1">
            <Badge
              variant={service.status === 'active' ? 'success' : 'neutral'}
              dot
            >
              {service.status === 'active' ? 'Active' : 'Inactive'}
            </Badge>
            <p className="text-lg font-bold text-foreground tabular-nums">
              {formatPrice(service.price, service.currency)}
            </p>
          </div>
        </div>

        {service.description && (
          <div>
            <p className="text-xs font-medium text-text-muted">Description</p>
            <p className="mt-1 text-sm leading-relaxed text-text-secondary">
              {service.description}
            </p>
          </div>
        )}

        <dl className="grid grid-cols-2 gap-4 rounded-xl border border-border bg-background/60 p-4 text-sm">
          <div>
            <dt className="text-xs text-text-muted">Duration</dt>
            <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-foreground">
              <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {service.duration} mins
            </dd>
          </div>
          <div>
            <dt className="text-xs text-text-muted">Buffer Time</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {service.bufferBefore}m before / {service.bufferAfter}m after
            </dd>
          </div>
          <div>
            <dt className="text-xs text-text-muted">Max Advance Window</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              Up to {service.advanceBookingDays} days
            </dd>
          </div>
          <div>
            <dt className="text-xs text-text-muted">Min Advance Notice</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {service.minimumAdvanceHours} hours
            </dd>
          </div>
        </dl>

        <p className="text-xs text-text-muted">
          Created {new Date(service.createdAt).toLocaleDateString()} · Last updated{' '}
          {new Date(service.updatedAt).toLocaleDateString()}
        </p>
      </div>
    </Modal>
  )
}
