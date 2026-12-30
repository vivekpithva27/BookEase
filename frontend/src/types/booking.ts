import type { AppointmentStatus } from './dashboard.ts'

export interface BookableBusiness {
  id: string
  businessName: string
  businessType: string
  businessDescription: string
  businessLocation: string
  businessLogo: string
  timezone: string
}

export interface AvailabilitySlot {
  startTime: string
  endTime: string
  availableStaffIds: string[]
}

export interface AvailabilityResponse {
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

export interface BookingRecord {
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
  serviceSnapshot: {
    name: string
    category: string
    description: string
    duration: number
    bufferBefore: number
    bufferAfter: number
  }
  staffSnapshot: {
    fullName: string
    jobTitle: string
    email: string
  }
  businessSnapshot: {
    businessName: string
    businessType: string
    location: string
  }
  priceSnapshot: {
    amount: number
    currency: string
  }
  customerDetails: {
    fullName: string
    email: string
    phone: string
  }
  notes: string
  status: AppointmentStatus
  paymentStatus: 'unpaid' | 'paid' | 'refunded'
  cancellationReason?: string
  cancelledAt?: string
  rescheduledAt?: string
  createdAt: string
  updatedAt: string
}

export interface CreateBookingPayload {
  businessId: string
  serviceId: string
  staffId: string
  appointmentDate: string
  startTime: string
  customerDetails: {
    fullName: string
    email: string
    phone: string
  }
  notes: string
}
