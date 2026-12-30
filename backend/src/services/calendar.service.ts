import mongoose from 'mongoose'
import { Appointment } from '../models/Appointment.js'
import {
  BusinessHours,
  buildDefaultBusinessHours,
} from '../models/BusinessHours.js'
import { Holiday } from '../models/Holiday.js'
import { Staff } from '../models/Staff.js'
import { User } from '../models/User.js'
import {
  APPOINTMENT_STATUSES,
  type AppointmentStatus,
  type SafeAppointment,
} from '../types/appointment.js'
import type { SafeBusinessHours, SafeHoliday } from '../types/calendar.js'
import { AppError } from '../utils/AppError.js'
import {
  getDayOfWeek,
  isValidCalendarDate,
  minutesToTime,
  resolveSafeTimezone,
  timeToMinutes,
} from '../utils/timezone.js'
import type {
  CalendarRescheduleInput,
  CreateHolidayInput,
  UpdateBusinessHoursInput,
} from '../validators/calendar.validator.js'
import { calculateAvailability } from './availability.service.js'
import { dispatchNotification } from './notification.service.js'

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export async function getCalendarAppointments(
  ownerId: string,
  query: {
    startDate: string
    endDate: string
    staffId?: string
    serviceId?: string
    status?: string
    search?: string
  },
): Promise<{
  timezone: string
  startDate: string
  endDate: string
  appointments: SafeAppointment[]
}> {
  if (!isValidCalendarDate(query.startDate) || !isValidCalendarDate(query.endDate)) {
    throw new AppError('startDate and endDate must be valid YYYY-MM-DD dates.', 400)
  }

  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)
  const owner = await User.findById(ownerObjectId).select('timezone').lean()
  const timezone = resolveSafeTimezone(owner?.timezone)

  const filter: Record<string, unknown> = {
    workspaceId: ownerObjectId,
    appointmentDate: { $gte: query.startDate, $lte: query.endDate },
  }

  if (query.staffId && query.staffId !== 'all') {
    if (!mongoose.isValidObjectId(query.staffId)) {
      throw new AppError('Invalid staff identifier.', 400)
    }
    filter.staffId = new mongoose.Types.ObjectId(query.staffId)
  }

  if (query.serviceId && query.serviceId !== 'all') {
    if (!mongoose.isValidObjectId(query.serviceId)) {
      throw new AppError('Invalid service identifier.', 400)
    }
    filter.serviceId = new mongoose.Types.ObjectId(query.serviceId)
  }

  if (
    query.status &&
    query.status !== 'all' &&
    (APPOINTMENT_STATUSES as readonly string[]).includes(query.status)
  ) {
    filter.status = query.status as AppointmentStatus
  }

  if (query.search && query.search.trim().length > 0) {
    const pattern = new RegExp(escapeRegExp(query.search.trim()), 'i')
    filter.$or = [
      { 'customerDetails.fullName': pattern },
      { 'serviceSnapshot.name': pattern },
      { 'staffSnapshot.fullName': pattern },
    ]
  }

  const docs = await Appointment.find(filter).sort({
    appointmentDate: 1,
    startTime: 1,
  })

  return {
    timezone,
    startDate: query.startDate,
    endDate: query.endDate,
    appointments: docs.map((d) => d.toSafeAppointment()),
  }
}

export async function getCalendarStaffAvailability(
  ownerId: string,
  query: { date: string; staffId?: string },
) {
  if (!isValidCalendarDate(query.date)) {
    throw new AppError('Please provide a valid date (YYYY-MM-DD).', 400)
  }

  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)
  const dayOfWeek = getDayOfWeek(query.date)

  const staffFilter: Record<string, unknown> = {
    workspaceId: ownerObjectId,
    isArchived: false,
  }
  if (query.staffId && query.staffId !== 'all') {
    if (!mongoose.isValidObjectId(query.staffId)) {
      throw new AppError('Invalid staff identifier.', 400)
    }
    staffFilter._id = new mongoose.Types.ObjectId(query.staffId)
  }

  const [staffDocs, appointments, holidays, businessHours] = await Promise.all([
    Staff.find(staffFilter).sort({ fullName: 1 }),
    Appointment.find({
      workspaceId: ownerObjectId,
      appointmentDate: query.date,
      status: { $in: ['pending', 'confirmed'] },
    }).sort({ startTime: 1 }),
    Holiday.find({ workspaceId: ownerObjectId, date: query.date }),
    BusinessHours.findOne({ workspaceId: ownerObjectId }),
  ])

  const staffSchedules = staffDocs.map((s) => {
    const daySchedule = s.workingHours.find((d) => d.day === dayOfWeek)
    const staffAppts = appointments.filter((a) => String(a.staffId) === String(s._id))
    return {
      staffId: String(s._id),
      fullName: s.fullName,
      jobTitle: s.jobTitle,
      status: s.status,
      isAvailable: Boolean(daySchedule?.isAvailable),
      intervals: daySchedule?.intervals ?? [],
      breaks: daySchedule?.breaks ?? [],
      appointmentCount: staffAppts.length,
    }
  })

  return {
    date: query.date,
    dayOfWeek,
    holidays: holidays.map((h) => h.toSafeHoliday()),
    businessHours: businessHours ? businessHours.toSafeBusinessHours() : null,
    staffSchedules,
  }
}

export async function getOrCreateBusinessHours(
  ownerId: string,
): Promise<SafeBusinessHours> {
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)
  let doc = await BusinessHours.findOne({ workspaceId: ownerObjectId })

  if (!doc) {
    const owner = await User.findById(ownerObjectId).select('timezone').lean()
    doc = await BusinessHours.create({
      workspaceId: ownerObjectId,
      businessOwnerId: ownerObjectId,
      timezone: resolveSafeTimezone(owner?.timezone),
      weeklyHours: buildDefaultBusinessHours(),
      specialHours: [],
    })
  }

  return doc.toSafeBusinessHours()
}

export async function updateBusinessHours(
  ownerId: string,
  input: UpdateBusinessHoursInput,
): Promise<SafeBusinessHours> {
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)
  const timezone = input.timezone
    ? resolveSafeTimezone(input.timezone)
    : undefined

  // Note: Updating BusinessHours never overwrites Staff.workingHours.
  const updated = await BusinessHours.findOneAndUpdate(
    { workspaceId: ownerObjectId },
    {
      $set: {
        businessOwnerId: ownerObjectId,
        weeklyHours: input.weeklyHours,
        specialHours: input.specialHours,
        ...(timezone ? { timezone } : {}),
      },
    },
    { upsert: true, returnDocument: 'after', runValidators: true },
  )

  if (timezone) {
    await User.findByIdAndUpdate(ownerObjectId, { $set: { timezone } })
  }

  return updated.toSafeBusinessHours()
}

export async function listHolidays(
  ownerId: string,
  query?: { startDate?: string; endDate?: string },
): Promise<SafeHoliday[]> {
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)
  const filter: Record<string, unknown> = { workspaceId: ownerObjectId }

  if (query?.startDate && query?.endDate) {
    filter.date = { $gte: query.startDate, $lte: query.endDate }
  }

  const docs = await Holiday.find(filter).sort({ date: 1 })
  return docs.map((d) => d.toSafeHoliday())
}

export async function createHoliday(
  ownerId: string,
  input: CreateHolidayInput,
): Promise<SafeHoliday> {
  if (!isValidCalendarDate(input.date)) {
    throw new AppError('Invalid holiday date.', 400)
  }

  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)
  const doc = await Holiday.create({
    workspaceId: ownerObjectId,
    businessOwnerId: ownerObjectId,
    title: input.title,
    date: input.date,
    isFullDay: input.isFullDay,
    startTime: input.isFullDay ? '00:00' : input.startTime,
    endTime: input.isFullDay ? '23:59' : input.endTime,
    description: input.description,
  })

  return doc.toSafeHoliday()
}

export async function deleteHoliday(
  ownerId: string,
  holidayId: string,
): Promise<void> {
  if (!mongoose.isValidObjectId(holidayId)) {
    throw new AppError('Invalid holiday identifier.', 400)
  }

  const deleted = await Holiday.findOneAndDelete({
    _id: holidayId,
    workspaceId: new mongoose.Types.ObjectId(ownerId),
  })

  if (!deleted) {
    throw new AppError('Holiday not found.', 404)
  }
}

export async function rescheduleAppointmentFromCalendar(
  ownerId: string,
  appointmentId: string,
  input: CalendarRescheduleInput,
): Promise<SafeAppointment> {
  if (!mongoose.isValidObjectId(appointmentId)) {
    throw new AppError('Invalid appointment identifier.', 400)
  }
  if (!isValidCalendarDate(input.appointmentDate)) {
    throw new AppError('Invalid target appointment date.', 400)
  }

  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)
  const appointment = await Appointment.findOne({
    _id: appointmentId,
    workspaceId: ownerObjectId,
  })

  if (!appointment) {
    throw new AppError('Appointment not found.', 404)
  }

  if (
    appointment.status === 'cancelled' ||
    appointment.status === 'rejected' ||
    appointment.status === 'completed'
  ) {
    throw new AppError(
      `Cannot reschedule an appointment with status "${appointment.status}".`,
      400,
    )
  }

  const targetStaffId = input.staffId || String(appointment.staffId)
  if (!mongoose.isValidObjectId(targetStaffId)) {
    throw new AppError('Invalid staff identifier.', 400)
  }

  const staffMember = await Staff.findOne({
    _id: targetStaffId,
    workspaceId: ownerObjectId,
    status: 'active',
    isArchived: false,
  })

  if (!staffMember) {
    throw new AppError('Target staff member not found or inactive.', 404)
  }

  const availability = await calculateAvailability({
    businessId: ownerId,
    serviceId: String(appointment.serviceId),
    date: input.appointmentDate,
    staffId: targetStaffId,
    excludeAppointmentId: appointmentId,
    ignoreAdvancePolicy: true,
  })

  const slot = availability.slots.find((s) => s.startTime === input.startTime)
  if (!slot) {
    throw new AppError(
      'Target time slot conflicts with working hours, breaks, holidays, or another appointment.',
      409,
    )
  }

  const startMinutes = timeToMinutes(input.startTime)
  const endMinutes = startMinutes + availability.serviceDuration

  appointment.staffId = staffMember._id
  appointment.staffSnapshot = {
    fullName: staffMember.fullName,
    jobTitle: staffMember.jobTitle,
    email: staffMember.email,
  }
  appointment.appointmentDate = input.appointmentDate
  appointment.startTime = input.startTime
  appointment.endTime = minutesToTime(endMinutes)
  appointment.effectiveStartMinutes = startMinutes - availability.bufferBefore
  appointment.effectiveEndMinutes = endMinutes + availability.bufferAfter
  appointment.rescheduledAt = new Date()
  await appointment.save()

  const safe = appointment.toSafeAppointment()
  void dispatchNotification({
    recipientId: String(appointment.customerId),
    workspaceId: String(appointment.workspaceId),
    type: 'appointment_rescheduled',
    title: 'Appointment Rescheduled',
    message: `Your appointment for ${appointment.serviceSnapshot.name} was rescheduled to ${input.appointmentDate} at ${input.startTime} with ${staffMember.fullName}.`,
    relatedEntityId: safe.id,
    relatedEntityType: 'appointment',
  }).catch(() => {})

  return safe
}
