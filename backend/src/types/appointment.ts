export const APPOINTMENT_STATUSES = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
  'rejected',
] as const

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number]

export const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export interface ServiceSnapshot {
  name: string
  category: string
  description: string
  duration: number
  bufferBefore: number
  bufferAfter: number
}

export interface StaffSnapshot {
  fullName: string
  jobTitle: string
  email: string
}

export interface BusinessSnapshot {
  businessName: string
  businessType: string
  location: string
}

export interface PriceSnapshot {
  amount: number
  currency: string
}

export interface CustomerDetailsSnapshot {
  fullName: string
  email: string
  phone: string
}

export interface SafeAppointment {
  id: string
  workspaceId: string
  businessOwnerId: string
  customerId: string
  businessId: string
  serviceId: string
  staffId: string
  appointmentDate: string
  startTime: string
  endTime: string
  timezone: string
  serviceSnapshot: ServiceSnapshot
  staffSnapshot: StaffSnapshot
  businessSnapshot: BusinessSnapshot
  priceSnapshot: PriceSnapshot
  customerDetails: CustomerDetailsSnapshot
  notes: string
  status: AppointmentStatus
  paymentStatus: PaymentStatus
  cancellationReason?: string
  cancelledAt?: string
  rescheduledAt?: string
  createdAt: string
  updatedAt: string
}

export interface AvailabilitySlot {
  startTime: string
  endTime: string
  availableStaffIds: string[]
}

export interface AvailabilityResult {
  businessId: string
  serviceId: string
  date: string
  timezone: string
  serviceDuration: number
  bufferBefore: number
  bufferAfter: number
  advanceBookingDays: number
  minimumAdvanceHours: number
  slots: AvailabilitySlot[]
}
