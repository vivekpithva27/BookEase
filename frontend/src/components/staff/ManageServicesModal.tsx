import { Check } from 'lucide-react'
import { useState } from 'react'
import type { ServiceItem } from '../../types/service.ts'
import type { StaffMember } from '../../types/staff.ts'
import { Button, Modal } from '../common/index.ts'

export interface ManageServicesModalProps {
  staff: StaffMember | null
  availableServices: ServiceItem[]
  onClose: () => void
  onSave: (staff: StaffMember, serviceIds: string[]) => Promise<void>
}

export function ManageServicesModal({
  staff,
  availableServices,
  onClose,
  onSave,
}: ManageServicesModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    () => staff?.assignedServices.map((s) => s.id) ?? [],
  )
  const [saving, setSaving] = useState(false)

  if (!staff) return null

  const toggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await onSave(staff, selectedIds)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={Boolean(staff)}
      onClose={() => !saving && onClose()}
      size="md"
      title={`Manage Services — ${staff.fullName}`}
      description="Select which services this staff member can perform."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button loading={saving} onClick={() => void handleSave()}>
            Save Assignments
          </Button>
        </>
      }
    >
      {availableServices.length === 0 ? (
        <p className="text-sm text-text-secondary">
          No services available in your workspace yet.
        </p>
      ) : (
        <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {availableServices.map((service) => {
            const selected = selectedIds.includes(service.id)
            return (
              <button
                key={service.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggle(service.id)}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                  selected
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-border bg-surface text-foreground hover:border-border-strong'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{service.name}</p>
                  <p className="text-xs text-text-secondary">
                    {service.category} · {service.duration} mins
                  </p>
                </div>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                    selected
                      ? 'border-primary bg-primary text-white'
                      : 'border-border-strong bg-surface'
                  }`}
                >
                  {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </Modal>
  )
}
