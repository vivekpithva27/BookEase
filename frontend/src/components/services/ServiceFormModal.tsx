import { AlertCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { ApiClientError } from '../../services/api.ts'
import {
  CURRENCY_OPTIONS,
  SERVICE_CATEGORY_PRESETS,
  type ServiceCurrency,
  type ServiceItem,
  type ServicePayload,
  type ServiceStatus,
} from '../../types/service.ts'
import { Button, Input, Modal, Select } from '../common/index.ts'

export interface ServiceFormModalProps {
  open: boolean
  initialService: ServiceItem | null
  onClose: () => void
  onSubmit: (payload: ServicePayload) => Promise<void>
}

interface FormState {
  name: string
  category: string
  description: string
  image: string
  duration: string
  price: string
  currency: ServiceCurrency
  bufferBefore: string
  bufferAfter: string
  advanceBookingDays: string
  minimumAdvanceHours: string
  status: ServiceStatus
}

function getInitialFormState(service: ServiceItem | null): FormState {
  if (!service) {
    return {
      name: '',
      category: 'General',
      description: '',
      image: '',
      duration: '30',
      price: '500',
      currency: 'INR',
      bufferBefore: '0',
      bufferAfter: '0',
      advanceBookingDays: '30',
      minimumAdvanceHours: '2',
      status: 'active',
    }
  }

  return {
    name: service.name,
    category: service.category,
    description: service.description,
    image: service.image,
    duration: String(service.duration),
    price: String(service.price),
    currency: service.currency,
    bufferBefore: String(service.bufferBefore),
    bufferAfter: String(service.bufferAfter),
    advanceBookingDays: String(service.advanceBookingDays),
    minimumAdvanceHours: String(service.minimumAdvanceHours),
    status: service.status,
  }
}

export function ServiceFormModal({
  open,
  initialService,
  onClose,
  onSubmit,
}: ServiceFormModalProps) {
  const isEditing = Boolean(initialService)
  const [form, setForm] = useState<FormState>(() =>
    getInitialFormState(initialService),
  )
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }))
    }
  }

  const validate = (): ServicePayload | null => {
    const errors: Record<string, string> = {}

    if (form.name.trim().length < 2) {
      errors.name = 'Service name must be at least 2 characters.'
    }
    if (form.category.trim().length < 2) {
      errors.category = 'Category must be at least 2 characters.'
    }
    if (form.image.trim() && !/^https?:\/\/.+/i.test(form.image.trim())) {
      errors.image = 'Image must be a valid http:// or https:// URL.'
    }

    const duration = Number(form.duration)
    if (!Number.isInteger(duration) || duration < 5 || duration > 1440) {
      errors.duration = 'Duration must be between 5 and 1440 minutes.'
    }

    const price = Number(form.price)
    if (!Number.isFinite(price) || price < 0) {
      errors.price = 'Price must be 0 or greater.'
    }

    const bufferBefore = Number(form.bufferBefore)
    if (!Number.isInteger(bufferBefore) || bufferBefore < 0 || bufferBefore > 240) {
      errors.bufferBefore = 'Buffer before must be 0–240 minutes.'
    }

    const bufferAfter = Number(form.bufferAfter)
    if (!Number.isInteger(bufferAfter) || bufferAfter < 0 || bufferAfter > 240) {
      errors.bufferAfter = 'Buffer after must be 0–240 minutes.'
    }

    const advanceBookingDays = Number(form.advanceBookingDays)
    if (
      !Number.isInteger(advanceBookingDays) ||
      advanceBookingDays < 1 ||
      advanceBookingDays > 365
    ) {
      errors.advanceBookingDays = 'Advance booking days must be 1–365.'
    }

    const minimumAdvanceHours = Number(form.minimumAdvanceHours)
    if (
      !Number.isInteger(minimumAdvanceHours) ||
      minimumAdvanceHours < 0 ||
      minimumAdvanceHours > 720
    ) {
      errors.minimumAdvanceHours = 'Minimum advance hours must be 0–720.'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return null

    return {
      name: form.name.trim(),
      category: form.category.trim(),
      description: form.description.trim(),
      image: form.image.trim(),
      duration,
      price,
      currency: form.currency,
      bufferBefore,
      bufferAfter,
      advanceBookingDays,
      minimumAdvanceHours,
      status: form.status,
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
        setFormError('Unable to save service. Please try again.')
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
      title={isEditing ? 'Edit Service' : 'Add New Service'}
      description={
        isEditing
          ? 'Update service details, pricing, and booking rules.'
          : 'Define a new bookable service for your business.'
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="service-form" loading={submitting}>
            {isEditing ? 'Save Changes' : 'Create Service'}
          </Button>
        </>
      }
    >
      <form id="service-form" onSubmit={handleSubmit} noValidate className="space-y-4">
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
            label="Service Name"
            placeholder="e.g., Signature Haircut"
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
            error={fieldErrors.name}
            required
          />

          <div>
            <Input
              label="Service Category"
              list="service-category-presets"
              placeholder="e.g., Hair & Beauty"
              value={form.category}
              onChange={(e) => updateField('category', e.target.value)}
              error={fieldErrors.category}
              required
            />
            <datalist id="service-category-presets">
              {SERVICE_CATEGORY_PRESETS.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>
        </div>

        <div>
          <label
            htmlFor="service-description"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            Service Description
          </label>
          <textarea
            id="service-description"
            rows={3}
            placeholder="Describe what is included in this service..."
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
            className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground shadow-xs transition-colors placeholder:text-text-muted hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary"
          />
          {fieldErrors.description && (
            <p className="mt-1 text-xs text-danger-text">{fieldErrors.description}</p>
          )}
        </div>

        <Input
          label="Service Image URL"
          type="url"
          placeholder="https://example.com/images/service.jpg"
          value={form.image}
          onChange={(e) => updateField('image', e.target.value)}
          error={fieldErrors.image}
          hint="Optional https:// image URL."
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Duration (minutes)"
            type="number"
            min={5}
            max={1440}
            value={form.duration}
            onChange={(e) => updateField('duration', e.target.value)}
            error={fieldErrors.duration}
            required
          />
          <Input
            label="Price"
            type="number"
            min={0}
            step="0.01"
            value={form.price}
            onChange={(e) => updateField('price', e.target.value)}
            error={fieldErrors.price}
            required
          />
          <Select
            label="Currency"
            value={form.currency}
            onChange={(e) =>
              updateField('currency', e.target.value as ServiceCurrency)
            }
            options={CURRENCY_OPTIONS}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Buffer Before (minutes)"
            type="number"
            min={0}
            max={240}
            value={form.bufferBefore}
            onChange={(e) => updateField('bufferBefore', e.target.value)}
            error={fieldErrors.bufferBefore}
          />
          <Input
            label="Buffer After (minutes)"
            type="number"
            min={0}
            max={240}
            value={form.bufferAfter}
            onChange={(e) => updateField('bufferAfter', e.target.value)}
            error={fieldErrors.bufferAfter}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Max Advance Booking (days)"
            type="number"
            min={1}
            max={365}
            value={form.advanceBookingDays}
            onChange={(e) => updateField('advanceBookingDays', e.target.value)}
            error={fieldErrors.advanceBookingDays}
          />
          <Input
            label="Min Advance Notice (hours)"
            type="number"
            min={0}
            max={720}
            value={form.minimumAdvanceHours}
            onChange={(e) => updateField('minimumAdvanceHours', e.target.value)}
            error={fieldErrors.minimumAdvanceHours}
          />
          <Select
            label="Service Status"
            value={form.status}
            onChange={(e) =>
              updateField('status', e.target.value as ServiceStatus)
            }
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
          />
        </div>
      </form>
    </Modal>
  )
}
