import mongoose from 'mongoose'
import { Appointment } from '../models/Appointment.js'
import { Service } from '../models/Service.js'
import { Staff } from '../models/Staff.js'
import { User } from '../models/User.js'
import { USER_ROLES } from '../types/api.js'
import type { AppointmentStatus, SafeAppointment } from '../types/appointment.js'
import type { SafeUser } from '../types/auth.js'
import { AppError } from '../utils/AppError.js'
import {
  diffDays,
  getNowInTimezone,
  isValidCalendarDate,
  minutesToTime,
  resolveSafeTimezone,
  timeToMinutes,
} from '../utils/timezone.js'
import type {
  CreateBookingInput,
  RescheduleBookingInput,
} from '../validators/booking.validator.js'
import { calculateAvailability, loadAvailabilityContext } from './availability.service.js'
import { dispatchNotification } from './notification.service.js'

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Acquires a short-lived atomic lock per (staffId, appointmentDate) using
 * MongoDB's atomic `insertOne` on a dedicated `booking_locks` collection.
 * Works identically on both standalone MongoDB and replica sets.
 */
async function withStaffDateLock<T>(
  staffId: string,
  appointmentDate: string,
  work: () => Promise<T>,
): Promise<T> {
  const db = mongoose.connection.db
  if (!db) {
    return work()
  }

  const locks = db.collection<{ _id: string; expiresAt: Date }>('booking_locks')
  const lockId = `${staffId}:${appointmentDate}`
  const deadline = Date.now() + 4000

  let acquired = false
  while (Date.now() < deadline) {
    try {
      await locks.insertOne({
        _id: lockId,
        expiresAt: new Date(Date.now() + 10000),
      })
      acquired = true
      break
    } catch (err) {
      const code = (err as { code?: number }).code
      if (code !== 11000) throw err

      // Clear stale lock if a previous process crashed
      await locks.deleteOne({ _id: lockId, expiresAt: { $lt: new Date() } })
      await sleep(35)
    }
  }

  if (!acquired) {
    throw new AppError(
      'Another booking is currently being finalized for this slot. Please try again.',
      409,
    )
  }

  try {
    return await work()
  } finally {
    await locks.deleteOne({ _id: lockId }).catch(() => { })
  }
}

export interface PublicBusinessItem {
  id: string
  businessName: string
  businessType: string
  businessDescription: string
  businessLocation: string
  businessLogo: string
  timezone: string
}

export async function listBookableBusinesses(query: {
  search?: string
  category?: string
}): Promise<{ businesses: PublicBusinessItem[]; categories: string[] }> {
  const baseFilter: Record<string, unknown> = {
    role: USER_ROLES.BUSINESS_OWNER,
    isActive: true,
    businessStatus: { $nin: ['suspended', 'inactive'] },
    businessName: { $exists: true, $ne: '' },
  }

  const filter: Record<string, unknown> = { ...baseFilter }
  if (query.category && query.category !== 'all') {
    filter.businessType = query.category
  }
  if (query.search && query.search.trim().length > 0) {
    const pattern = new RegExp(escapeRegExp(query.search.trim()), 'i')
    filter.$or = [
      { businessName: pattern },
      { businessType: pattern },
      { businessDescription: pattern },
      { businessLocation: pattern },
    ]
  }

  const [docs, categories] = await Promise.all([
    User.find(filter)
      .select(
        'businessName businessType businessDescription businessLocation businessLogo timezone',
      )
      .sort({ businessName: 1 }),
    User.distinct('businessType', baseFilter),
  ])

  return {
    businesses: docs.map((doc) => ({
      id: String(doc._id),
      businessName: doc.businessName ?? '',
      businessType: doc.businessType ?? 'Service Business',
      businessDescription: doc.businessDescription ?? '',
      businessLocation: doc.businessLocation ?? '',
      businessLogo: doc.businessLogo ?? '',
      timezone: resolveSafeTimezone(doc.timezone),
    })),
    categories: (categories as string[])
      .filter((c) => typeof c === 'string' && c.trim().length > 0)
      .sort((a, b) => a.localeCompare(b)),
  }
}

export async function listBusinessBookableServices(businessId: string) {
  if (!mongoose.isValidObjectId(businessId)) {
    throw new AppError('Invalid business identifier.', 400)
  }

  const business = await User.findOne({
    _id: businessId,
    role: USER_ROLES.BUSINESS_OWNER,
    isActive: true,
  }).lean()
  if (!business) {
    throw new AppError('Business not found.', 404)
  }

  const services = await Service.find({
    workspaceId: business._id,
    status: 'active',
    isArchived: false,
  }).sort({ name: 1 })

  return services.map((s) => s.toSafeService())
}

export async function listBusinessBookableStaff(
  businessId: string,
  serviceId?: string,
) {
  if (!mongoose.isValidObjectId(businessId)) {
    throw new AppError('Invalid business identifier.', 400)
  }

  const business = await User.findOne({
    _id: businessId,
    role: USER_ROLES.BUSINESS_OWNER,
    isActive: true,
  }).lean()
  if (!business) {
    throw new AppError('Business not found.', 404)
  }

  const filter: Record<string, unknown> = {
    workspaceId: business._id,
    status: 'active',
    isArchived: false,
  }

  if (serviceId) {
    if (!mongoose.isValidObjectId(serviceId)) {
      throw new AppError('Invalid service identifier.', 400)
    }
    filter.assignedServices = new mongoose.Types.ObjectId(serviceId)
  }

  const staff = await Staff.find(filter)
    .populate('assignedServices', 'name category duration status')
    .sort({ fullName: 1 })

  return staff.map((s) => s.toSafeStaff())
}

export async function createCustomerBooking(
  customer: SafeUser,
  input: CreateBookingInput,
): Promise<SafeAppointment> {
  if (!isValidCalendarDate(input.appointmentDate)) {
    throw new AppError('Invalid appointment date.', 400)
  }

  const availability = await calculateAvailability({
    businessId: input.businessId,
    serviceId: input.serviceId,
    date: input.appointmentDate,
    staffId: input.staffId,
  })

  const matchingSlot = availability.slots.find(
    (slot) => slot.startTime === input.startTime,
  )
  if (!matchingSlot || matchingSlot.availableStaffIds.length === 0) {
    throw new AppError(
      'Selected time slot is unavailable or outside booking policy.',
      409,
    )
  }

  // Pick requested staffId or first available staff when "any" was selected.
  const targetStaffId =
    input.staffId && input.staffId !== 'any'
      ? input.staffId
      : matchingSlot.availableStaffIds[0]

  const { business, service, eligibleStaff, timezone } =
    await loadAvailabilityContext(input.businessId, input.serviceId, targetStaffId)

  const staffMember = eligibleStaff[0]
  if (!staffMember) {
    throw new AppError('Selected staff member is unavailable.', 404)
  }

  const startMinutes = timeToMinutes(input.startTime)
  const endMinutes = startMinutes + service.duration
  const effStart = startMinutes - service.bufferBefore
  const effEnd = endMinutes + service.bufferAfter

  return withStaffDateLock(
    String(staffMember._id),
    input.appointmentDate,
    async () => {
      // Authoritative re-check inside atomic lock to prevent concurrent double booking
      const recheck = await calculateAvailability({
        businessId: input.businessId,
        serviceId: input.serviceId,
        date: input.appointmentDate,
        staffId: String(staffMember._id),
      })

      const stillOpen = recheck.slots.some((s) => s.startTime === input.startTime)
      if (!stillOpen) {
        throw new AppError(
          'This time slot was just booked. Please select another time.',
          409,
        )
      }

      const appointment = await Appointment.create({
        workspaceId: business._id,
        businessOwnerId: business._id,
        customerId: new mongoose.Types.ObjectId(customer.id),
        businessId: business._id,
        serviceId: service._id,
        staffId: staffMember._id,
        appointmentDate: input.appointmentDate,
        startTime: input.startTime,
        endTime: minutesToTime(endMinutes),
        effectiveStartMinutes: effStart,
        effectiveEndMinutes: effEnd,
        timezone,
        serviceSnapshot: {
          name: service.name,
          category: service.category,
          description: service.description,
          duration: service.duration,
          bufferBefore: service.bufferBefore,
          bufferAfter: service.bufferAfter,
        },
        staffSnapshot: {
          fullName: staffMember.fullName,
          jobTitle: staffMember.jobTitle,
          email: staffMember.email,
        },
        businessSnapshot: {
          businessName: business.businessName ?? `${business.fullName}'s Business`,
          businessType: business.businessType ?? 'Service Business',
          location: business.businessLocation ?? '',
        },
        priceSnapshot: {
          amount: service.price,
          currency: service.currency,
        },
        customerDetails: {
          fullName: input.customerDetails.fullName,
          email: input.customerDetails.email,
          phone: input.customerDetails.phone,
        },
        notes: input.notes,
        status: 'pending',
        paymentStatus: 'unpaid',
      })

      const safe = appointment.toSafeAppointment()
      void Promise.all([
        dispatchNotification({
          recipientId: customer.id,
          workspaceId: String(business._id),
          type: 'appointment_booked',
          title: 'Appointment Booked',
          message: `Your booking for ${service.name} with ${staffMember.fullName} on ${input.appointmentDate} at ${input.startTime} is received.`,
          relatedEntityId: safe.id,
          relatedEntityType: 'appointment',
          dedupeKey: `booked:cust:${safe.id}`,
        }),
        dispatchNotification({
          recipientId: String(business._id),
          workspaceId: String(business._id),
          type: 'appointment_booked',
          title: 'New Appointment Received',
          message: `${input.customerDetails.fullName} booked ${service.name} with ${staffMember.fullName} on ${input.appointmentDate} at ${input.startTime}.`,
          relatedEntityId: safe.id,
          relatedEntityType: 'appointment',
          dedupeKey: `booked:owner:${safe.id}`,
        }),
      ]).catch(() => { })

      return safe
    },
  )
}

export async function listCustomerBookings(
  customerId: string,
  query: { scope?: 'upcoming' | 'past' | 'all'; page: number; limit: number },
) {
  const customerObjectId = new mongoose.Types.ObjectId(customerId)
  const filter: Record<string, unknown> = { customerId: customerObjectId }

  if (query.scope === 'upcoming') {
    filter.status = { $in: ['pending', 'confirmed'] }
  } else if (query.scope === 'past') {
    filter.status = { $in: ['completed', 'cancelled', 'rejected'] }
  }

  const page = Math.max(1, query.page)
  const limit = Math.min(50, Math.max(1, query.limit))
  const skip = (page - 1) * limit

  const [docs, totalItems] = await Promise.all([
    Appointment.find(filter)
      .sort({ appointmentDate: -1, startTime: -1 })
      .skip(skip)
      .limit(limit),
    Appointment.countDocuments(filter),
  ])

  const totalPages = Math.max(1, Math.ceil(totalItems / limit))
  return {
    bookings: docs.map((d) => d.toSafeAppointment()),
    pagination: {
      page: Math.min(page, totalPages),
      limit,
      totalItems,
      totalPages,
    },
  }
}

export async function getBookingByIdForUser(
  user: SafeUser,
  bookingId: string,
): Promise<SafeAppointment> {
  if (!mongoose.isValidObjectId(bookingId)) {
    throw new AppError('Invalid appointment identifier.', 400)
  }

  const filter: Record<string, unknown> = { _id: bookingId }
  if (user.role === USER_ROLES.CUSTOMER) {
    filter.customerId = new mongoose.Types.ObjectId(user.id)
  } else if (user.role === USER_ROLES.BUSINESS_OWNER) {
    filter.workspaceId = new mongoose.Types.ObjectId(user.id)
  } else {
    throw new AppError('Forbidden.', 403)
  }

  const appointment = await Appointment.findOne(filter)
  if (!appointment) {
    throw new AppError('Appointment not found.', 404)
  }

  return appointment.toSafeAppointment()
}

export async function cancelCustomerBooking(
  customerId: string,
  bookingId: string,
  reason: string,
): Promise<SafeAppointment> {
  if (!mongoose.isValidObjectId(bookingId)) {
    throw new AppError('Invalid appointment identifier.', 400)
  }

  const appointment = await Appointment.findOne({
    _id: bookingId,
    customerId: new mongoose.Types.ObjectId(customerId),
  })

  if (!appointment) {
    throw new AppError('Appointment not found.', 404)
  }

  if (appointment.status !== 'pending' && appointment.status !== 'confirmed') {
    throw new AppError(
      `Cannot cancel an appointment with status "${appointment.status}".`,
      400,
    )
  }

  // Enforce service's minimumAdvanceHours policy when cancelling
  const service = await Service.findById(appointment.serviceId).lean()
  if (service && service.minimumAdvanceHours > 0) {
    const now = getNowInTimezone(appointment.timezone)
    const daysAhead = diffDays(now.dateStr, appointment.appointmentDate)
    const minutesUntil =
      daysAhead * 24 * 60 + (timeToMinutes(appointment.startTime) - now.minutesOfDay)
    if (minutesUntil < service.minimumAdvanceHours * 60) {
      throw new AppError(
        `Cancellations must be made at least ${service.minimumAdvanceHours} hours before the appointment.`,
        400,
      )
    }
  }

  appointment.status = 'cancelled'
  appointment.cancelledAt = new Date()
  if (reason) appointment.cancellationReason = reason
  await appointment.save()

  const safe = appointment.toSafeAppointment()
  void Promise.all([
    dispatchNotification({
      recipientId: customerId,
      workspaceId: String(appointment.workspaceId),
      type: 'appointment_cancelled',
      title: 'Appointment Cancelled',
      message: `Your appointment for ${appointment.serviceSnapshot.name} on ${appointment.appointmentDate} at ${appointment.startTime} was cancelled.`,
      relatedEntityId: safe.id,
      relatedEntityType: 'appointment',
      dedupeKey: `cancelled:cust:${safe.id}`,
    }),
    dispatchNotification({
      recipientId: String(appointment.businessOwnerId),
      workspaceId: String(appointment.workspaceId),
      type: 'appointment_cancelled',
      title: 'Appointment Cancelled by Customer',
      message: `${appointment.customerDetails.fullName} cancelled ${appointment.serviceSnapshot.name} on ${appointment.appointmentDate} at ${appointment.startTime}.`,
      relatedEntityId: safe.id,
      relatedEntityType: 'appointment',
      dedupeKey: `cancelled:owner:${safe.id}`,
    }),
  ]).catch(() => { })

  return safe
}

export async function rescheduleCustomerBooking(
  customerId: string,
  bookingId: string,
  input: RescheduleBookingInput,
): Promise<SafeAppointment> {
  if (!mongoose.isValidObjectId(bookingId)) {
    throw new AppError('Invalid appointment identifier.', 400)
  }
  if (!isValidCalendarDate(input.appointmentDate)) {
    throw new AppError('Invalid appointment date.', 400)
  }

  const appointment = await Appointment.findOne({
    _id: bookingId,
    customerId: new mongoose.Types.ObjectId(customerId),
  })

  if (!appointment) {
    throw new AppError('Appointment not found.', 404)
  }

  if (appointment.status !== 'pending' && appointment.status !== 'confirmed') {
    throw new AppError(
      `Cannot reschedule an appointment with status "${appointment.status}".`,
      400,
    )
  }

  const businessId = String(appointment.businessId)
  const serviceId = String(appointment.serviceId)
  const staffId = String(appointment.staffId)

  return withStaffDateLock(staffId, input.appointmentDate, async () => {
    const availability = await calculateAvailability({
      businessId,
      serviceId,
      date: input.appointmentDate,
      staffId,
      excludeAppointmentId: bookingId,
    })

    const slot = availability.slots.find((s) => s.startTime === input.startTime)
    if (!slot) {
      throw new AppError(
        'Selected time slot is unavailable for rescheduling.',
        409,
      )
    }

    const startMinutes = timeToMinutes(input.startTime)
    const endMinutes = startMinutes + availability.serviceDuration

    appointment.appointmentDate = input.appointmentDate
    appointment.startTime = input.startTime
    appointment.endTime = minutesToTime(endMinutes)
    appointment.effectiveStartMinutes = startMinutes - availability.bufferBefore
    appointment.effectiveEndMinutes = endMinutes + availability.bufferAfter
    appointment.rescheduledAt = new Date()
    await appointment.save()

    const safe = appointment.toSafeAppointment()
    void Promise.all([
      dispatchNotification({
        recipientId: customerId,
        workspaceId: String(appointment.workspaceId),
        type: 'appointment_rescheduled',
        title: 'Appointment Rescheduled',
        message: `Your appointment for ${appointment.serviceSnapshot.name} has been moved to ${input.appointmentDate} at ${input.startTime}.`,
        relatedEntityId: safe.id,
        relatedEntityType: 'appointment',
      }),
      dispatchNotification({
        recipientId: String(appointment.businessOwnerId),
        workspaceId: String(appointment.workspaceId),
        type: 'appointment_rescheduled',
        title: 'Appointment Rescheduled by Customer',
        message: `${appointment.customerDetails.fullName} rescheduled ${appointment.serviceSnapshot.name} to ${input.appointmentDate} at ${input.startTime}.`,
        relatedEntityId: safe.id,
        relatedEntityType: 'appointment',
      }),
    ]).catch(() => { })

    return safe
  })
}

export async function listBusinessAppointments(
  ownerId: string,
  query: {
    search?: string
    status?: AppointmentStatus | 'all'
    scope?: 'today' | 'upcoming' | 'all'
    page: number
    limit: number
  },
) {
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)
  const owner = await User.findById(ownerObjectId).select('timezone').lean()
  const timezone = resolveSafeTimezone(owner?.timezone)
  const todayStr = getNowInTimezone(timezone).dateStr

  const filter: Record<string, unknown> = { workspaceId: ownerObjectId }

  if (query.status && query.status !== 'all') {
    filter.status = query.status
  }

  if (query.scope === 'today') {
    filter.appointmentDate = todayStr
  } else if (query.scope === 'upcoming') {
    filter.appointmentDate = { $gte: todayStr }
    if (!query.status || query.status === 'all') {
      filter.status = { $in: ['pending', 'confirmed'] }
    }
  }

  if (query.search && query.search.trim().length > 0) {
    const pattern = new RegExp(escapeRegExp(query.search.trim()), 'i')
    filter.$or = [
      { 'customerDetails.fullName': pattern },
      { 'customerDetails.email': pattern },
      { 'serviceSnapshot.name': pattern },
      { 'staffSnapshot.fullName': pattern },
    ]
  }

  const page = Math.max(1, query.page)
  const limit = Math.min(50, Math.max(1, query.limit))
  const skip = (page - 1) * limit

  const [docs, totalItems] = await Promise.all([
    Appointment.find(filter)
      .sort({ appointmentDate: 1, startTime: 1 })
      .skip(skip)
      .limit(limit),
    Appointment.countDocuments(filter),
  ])

  const totalPages = Math.max(1, Math.ceil(totalItems / limit))
  return {
    appointments: docs.map((d) => d.toSafeAppointment()),
    pagination: {
      page: Math.min(page, totalPages),
      limit,
      totalItems,
      totalPages,
    },
  }
}

export async function updateBusinessAppointmentStatus(
  ownerId: string,
  appointmentId: string,
  status: AppointmentStatus,
): Promise<SafeAppointment> {
  if (!mongoose.isValidObjectId(appointmentId)) {
    throw new AppError('Invalid appointment identifier.', 400)
  }

  const appointment = await Appointment.findOne({
    _id: appointmentId,
    workspaceId: new mongoose.Types.ObjectId(ownerId),
  })

  if (!appointment) {
    throw new AppError('Appointment not found.', 404)
  }

  appointment.status = status
  if (status === 'cancelled' && !appointment.cancelledAt) {
    appointment.cancelledAt = new Date()
  }
  await appointment.save()

  const safe = appointment.toSafeAppointment()
  if (status === 'confirmed' || status === 'cancelled' || status === 'rejected') {
    const type =
      status === 'confirmed' ? 'appointment_confirmed' : 'appointment_cancelled'
    const title =
      status === 'confirmed'
        ? 'Appointment Confirmed'
        : status === 'rejected'
          ? 'Appointment Declined'
          : 'Appointment Cancelled'
    void dispatchNotification({
      recipientId: String(appointment.customerId),
      workspaceId: String(appointment.workspaceId),
      type,
      title,
      message: `Your appointment for ${appointment.serviceSnapshot.name} on ${appointment.appointmentDate} at ${appointment.startTime} is now ${status}.`,
      relatedEntityId: safe.id,
      relatedEntityType: 'appointment',
    }).catch(() => { })
  }

  return safe
}
