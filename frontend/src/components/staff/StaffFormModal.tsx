import { AlertCircle, Check } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { ApiClientError } from '../../services/api.ts'
import type { ServiceItem } from '../../types/service.ts'
import type { StaffMember, StaffPayload, StaffStatus } from '../../types/staff.ts'
import { Button, Input, Modal, Select } from '../common/index.ts'

export interface StaffFormModalProps {
  open: boolean
  initialStaff: StaffMember | null
  availableServices: ServiceItem[]
  onClose: () => void
  onSubmit: (payload: StaffPayload) => Promise<void>
}

interface FormState {
  fullName: string
  email: string
  phone: string
  profileImage: string
  jobTitle: string
  description: string
  assignedServices: string[]
  status: StaffStatus
  sendInvite: boolean
}

function buildInitialState(staff: StaffMember | null): FormState {
  if (!staff) {
    return {
      fullName: '',
      email: '',
      phone: '',
      profileImage: '',
      jobTitle: '',
      description: '',
      assignedServices: [],
      status: 'active',
      sendInvite: false,
    }
  }
  return {
    fullName: staff.fullName,
    email: staff.email,
    phone: staff.phone,
    profileImage: staff.profileImage,
    jobTitle: staff.jobTitle,
    description: staff.description,
    assignedServices: staff.assignedServices.map((s) => s.id),
    status: staff.status,
    sendInvite: false,
  }
}

export function StaffFormModal({
  open,
  initialStaff,
  availableServices,
  onClose,
  onSubmit,
}: StaffFormModalProps) {
  const isEditing = Boolean(initialStaff)
  const [form, setForm] = useState<FormState>(() => buildInitialState(initialStaff))
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }))
    }
  }

  const toggleService = (serviceId: string) => {
    setForm((prev) => ({
      ...prev,
      assignedServices: prev.assignedServices.includes(serviceId)
        ? prev.assignedServices.filter((id) => id !== serviceId)
        : [...prev.assignedServices, serviceId],
    }))
  }

  const validate = (): StaffPayload | null => {
    const errors: Record<string, string> = {}

    if (form.fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = 'Please enter a valid email address.'
    }
    if (form.phone.trim() && !/^[+\d][\d\s()-]{6,20}$/.test(form.phone.trim())) {
      errors.phone = 'Please enter a valid phone number.'
    }
    if (form.profileImage.trim() && !/^https?:\/\/.+/i.test(form.profileImage.trim())) {
      errors.profileImage = 'Profile image must be a valid http:// or https:// URL.'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return null

    return {
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      profileImage: form.profileImage.trim(),
      jobTitle: form.jobTitle.trim(),
      description: form.description.trim(),
      assignedServices: form.assignedServices,
      status: form.status,
      ...(isEditing ? {} : { sendInvite: form.sendInvite }),
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    const payload = validate()
    if (!payload) return

    setSubmitting(true)
    try {
      await onSubmit(payload)
      onClose()
    } catch (error) {
      if (error instanceof ApiClientError) {
        setFormError(error.message)
        if (error.errors) setFieldErrors(error.errors)
      } else {
        setFormError('Unable to save staff member. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={isEditing ? 'Edit Staff Member' : 'Add Staff Member'}
      description={
        isEditing
          ? 'Update team member details, assigned services, and employment status.'
          : 'Add a team member profile and optionally send an email invitation.'
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="staff-form" loading={submitting}>
            {isEditing ? 'Save Changes' : 'Add Staff Member'}
          </Button>
        </>
      }
    >
      <form id="staff-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-soft px-3.5 py-3 text-sm text-danger-text"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full Name"
            placeholder="e.g., Priya Sharma"
            value={form.fullName}
            onChange={(e) => updateField('fullName', e.target.value)}
            error={fieldErrors.fullName}
            required
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="priya@business.com"
            value={form.email}
            onChange={(e) => updateField('email', e.target.value)}
            error={fieldErrors.email}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Phone Number"
            type="tel"
            placeholder="+91 98765 43210"
            value={form.phone}
            onChange={(e) => updateField('phone', e.target.value)}
            error={fieldErrors.phone}
          />
          <Input
            label="Job Title"
            placeholder="e.g., Senior Stylist, Therapist"
            value={form.jobTitle}
            onChange={(e) => updateField('jobTitle', e.target.value)}
            error={fieldErrors.jobTitle}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Profile Image URL"
            type="url"
            placeholder="https://example.com/avatar.jpg"
            value={form.profileImage}
            onChange={(e) => updateField('profileImage', e.target.value)}
            error={fieldErrors.profileImage}
          />
          <Select
            label="Employment Status"
            value={form.status}
            onChange={(e) => updateField('status', e.target.value as StaffStatus)}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
          />
        </div>

        <div>
          <label
            htmlFor="staff-description"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            Staff Description
          </label>
          <textarea
            id="staff-description"
            rows={3}
            placeholder="Specialties, experience, or bio..."
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
            className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground shadow-xs transition-colors placeholder:text-text-muted hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary"
          />
        </div>

        {/* Multi-select Assigned Services */}
        <div>
          <span className="mb-1.5 block text-sm font-medium text-foreground">
            Assigned Services
          </span>
          {availableServices.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-3.5 py-3 text-xs text-text-secondary">
              No services found in your catalog yet. You can create services in
              Service Management and assign them later.
            </p>
          ) : (
            <div className="grid max-h-40 gap-2 overflow-y-auto rounded-xl border border-border bg-background/50 p-3 sm:grid-cols-2">
              {availableServices.map((svc) => {
                const selected = form.assignedServices.includes(svc.id)
                return (
                  <button
                    key={svc.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleService(svc.id)}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      selected
                        ? 'border-primary bg-primary-soft text-primary font-semibold'
                        : 'border-border bg-surface text-foreground hover:border-border-strong'
                    }`}
                  >
                    <span className="truncate">{svc.name}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  </button>
                )
              })}
            </div>
          )}
          {fieldErrors.assignedServices && (
            <p className="mt-1.5 text-xs text-danger-text">
              {fieldErrors.assignedServices}
            </p>
          )}
        </div>

        {!isEditing && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-surface-subtle/40 p-3 text-xs text-text-secondary select-none">
            <input
              type="checkbox"
              checked={form.sendInvite}
              onChange={(e) => updateField('sendInvite', e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-primary"
            />
            <span>
              Send an email invitation link to this staff member (does not create
              an active login account automatically).
            </span>
          </label>
        )}
      </form>
    </Modal>
  )
}
