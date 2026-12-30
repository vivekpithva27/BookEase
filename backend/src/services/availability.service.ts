import mongoose from 'mongoose'
import { Appointment } from '../models/Appointment.js'
import { BusinessHours } from '../models/BusinessHours.js'
import { Holiday } from '../models/Holiday.js'
import { Service, type IServiceDocument } from '../models/Service.js'
import { Staff, type IStaffDocument } from '../models/Staff.js'
import { User, type IUserDocument } from '../models/User.js'
import type { AvailabilityResult, AvailabilitySlot } from '../types/appointment.js'
import { USER_ROLES } from '../types/api.js'
import { AppError } from '../utils/AppError.js'
import {
  diffDays,
  getDayOfWeek,
  getNowInTimezone,
  isValidCalendarDate,
  minutesToTime,
  resolveSafeTimezone,
  timeToMinutes,
} from '../utils/timezone.js'

const SLOT_STEP_MINUTES = 15

export interface AvailabilityContext {
  business: IUserDocument
  service: IServiceDocument
  eligibleStaff: IStaffDocument[]
  timezone: string
}

export async function loadAvailabilityContext(
  businessId: string,
  serviceId: string,
  staffId?: string,
): Promise<AvailabilityContext> {
  if (!mongoose.isValidObjectId(businessId)) {
    throw new AppError('Invalid business identifier.', 400)
  }
  if (!mongoose.isValidObjectId(serviceId)) {
    throw new AppError('Invalid service identifier.', 400)
  }

  const business = await User.findOne({
    _id: businessId,
    role: USER_ROLES.BUSINESS_OWNER,
    isActive: true,
    businessStatus: { $nin: ['suspended', 'inactive'] },
  })
  if (!business) {
    throw new AppError('Business not found.', 404)
  }

  const service = await Service.findOne({
    _id: serviceId,
    workspaceId: business._id,
    status: 'active',
    isArchived: false,
  })
  if (!service) {
    throw new AppError('Active service not found for this business.', 404)
  }

  const staffFilter: Record<string, unknown> = {
    workspaceId: business._id,
    status: 'active',
    isArchived: false,
    assignedServices: service._id,
  }

  if (staffId && staffId !== 'any') {
    if (!mongoose.isValidObjectId(staffId)) {
      throw new AppError('Invalid staff identifier.', 400)
    }
    staffFilter._id = staffId
  }

  const eligibleStaff = await Staff.find(staffFilter)
  if (staffId && staffId !== 'any' && eligibleStaff.length === 0) {
    throw new AppError(
      'Selected staff member is not available or not assigned to this service.',
      404,
    )
  }

  return {
    business,
    service,
    eligibleStaff,
    timezone: resolveSafeTimezone(business.timezone),
  }
}

export async function calculateAvailability(params: {
  businessId: string
  serviceId: string
  date: string
  staffId?: string
  excludeAppointmentId?: string
  ignoreAdvancePolicy?: boolean
}): Promise<AvailabilityResult> {
  if (!isValidCalendarDate(params.date)) {
    throw new AppError('Please provide a valid appointment date (YYYY-MM-DD).', 400)
  }

  const { business, service, eligibleStaff, timezone } = await loadAvailabilityContext(
    params.businessId,
    params.serviceId,
    params.staffId,
  )

  const now = getNowInTimezone(timezone)
  const daysAhead = diffDays(now.dateStr, params.date)

  const baseResult: AvailabilityResult = {
    businessId: params.businessId,
    serviceId: params.serviceId,
    date: params.date,
    timezone,
    serviceDuration: service.duration,
    bufferBefore: service.bufferBefore,
    bufferAfter: service.bufferAfter,
    advanceBookingDays: service.advanceBookingDays,
    minimumAdvanceHours: service.minimumAdvanceHours,
    slots: [],
  }

  // Enforce past-date and max advance booking window
  if (daysAhead < 0 || (!params.ignoreAdvancePolicy && daysAhead > service.advanceBookingDays)) {
    return baseResult
  }

  if (eligibleStaff.length === 0) {
    return baseResult
  }

  const dayOfWeek = getDayOfWeek(params.date)

  // Check workspace holidays & business hours (if configured)
  const [businessHoursDoc, holidays] = await Promise.all([
    BusinessHours.findOne({ workspaceId: business._id }).lean(),
    Holiday.find({ workspaceId: business._id, date: params.date }).lean(),
  ])

  if (holidays.some((h) => h.isFullDay)) {
    return baseResult
  }

  const partialHolidayBlocks = holidays
    .filter((h) => !h.isFullDay)
    .map((h) => ({
      start: timeToMinutes(h.startTime),
      end: timeToMinutes(h.endTime),
    }))

  let businessWindow: { open: number; close: number; breaks: Array<{ start: number; end: number }> } | null =
    null

  if (businessHoursDoc) {
    const special = businessHoursDoc.specialHours.find(
      (s) => s.date === params.date,
    )
    if (special) {
      if (special.isClosed) return baseResult
      businessWindow = {
        open: timeToMinutes(special.openTime),
        close: timeToMinutes(special.closeTime),
        breaks: special.breaks.map((b) => ({
          start: timeToMinutes(b.startTime),
          end: timeToMinutes(b.endTime),
        })),
      }
    } else {
      const weekly = businessHoursDoc.weeklyHours.find((w) => w.day === dayOfWeek)
      if (weekly) {
        if (weekly.isClosed) return baseResult
        businessWindow = {
          open: timeToMinutes(weekly.openTime),
          close: timeToMinutes(weekly.closeTime),
          breaks: weekly.breaks.map((b) => ({
            start: timeToMinutes(b.startTime),
            end: timeToMinutes(b.endTime),
          })),
        }
      }
    }
  }

  const staffIds = eligibleStaff.map((s) => s._id)

  const existingFilter: Record<string, unknown> = {
    staffId: { $in: staffIds },
    appointmentDate: params.date,
    status: { $in: ['pending', 'confirmed'] },
  }
  if (params.excludeAppointmentId && mongoose.isValidObjectId(params.excludeAppointmentId)) {
    existingFilter._id = { $ne: params.excludeAppointmentId }
  }

  const existingAppointments = await Appointment.find(existingFilter)
    .select('staffId effectiveStartMinutes effectiveEndMinutes')
    .lean()

  const appointmentsByStaff = new Map<
    string,
    Array<{ start: number; end: number }>
  >()
  for (const appt of existingAppointments) {
    const key = String(appt.staffId)
    const list = appointmentsByStaff.get(key) ?? []
    list.push({
      start: appt.effectiveStartMinutes,
      end: appt.effectiveEndMinutes,
    })
    appointmentsByStaff.set(key, list)
  }

  const minNoticeMinutes = service.minimumAdvanceHours * 60
  const slotMap = new Map<number, AvailabilitySlot>()

  for (const staffMember of eligibleStaff) {
    const daySchedule = staffMember.workingHours.find((d) => d.day === dayOfWeek)
    if (!daySchedule || !daySchedule.isAvailable || daySchedule.intervals.length === 0) {
      continue
    }

    const staffBookings = appointmentsByStaff.get(String(staffMember._id)) ?? []
    const staffBreaks = daySchedule.breaks.map((b) => ({
      start: timeToMinutes(b.startTime),
      end: timeToMinutes(b.endTime),
    }))

    for (const interval of daySchedule.intervals) {
      const workStart = timeToMinutes(interval.startTime)
      const workEnd = timeToMinutes(interval.endTime)

      for (
        let startMin = workStart;
        startMin + service.duration <= workEnd;
        startMin += SLOT_STEP_MINUTES
      ) {
        const endMin = startMin + service.duration

        // Enforce minimum advance notice relative to current time in business timezone
        if (!params.ignoreAdvancePolicy) {
          const minutesFromNow = daysAhead * 24 * 60 + (startMin - now.minutesOfDay)
          if (minutesFromNow < minNoticeMinutes) {
            continue
          }
        }

        // Must fit within business working hours & not hit business breaks or partial holidays
        if (businessWindow) {
          if (startMin < businessWindow.open || endMin > businessWindow.close) {
            continue
          }
          const hitsBizBreak = businessWindow.breaks.some(
            (brk) => startMin < brk.end && endMin > brk.start,
          )
          if (hitsBizBreak) {
            continue
          }
        }

        const hitsHoliday = partialHolidayBlocks.some(
          (hol) => startMin < hol.end && endMin > hol.start,
        )
        if (hitsHoliday) {
          continue
        }

        // Must not overlap any staff break
        const hitsBreak = staffBreaks.some(
          (brk) => startMin < brk.end && endMin > brk.start,
        )
        if (hitsBreak) {
          continue
        }

        // Must not overlap any active (pending/confirmed) appointment including buffers
        const effStart = startMin - service.bufferBefore
        const effEnd = endMin + service.bufferAfter
        const hitsBooking = staffBookings.some(
          (existing) => effStart < existing.end && effEnd > existing.start,
        )
        if (hitsBooking) {
          continue
        }

        const existingSlot = slotMap.get(startMin)
        const staffIdStr = String(staffMember._id)
        if (existingSlot) {
          existingSlot.availableStaffIds.push(staffIdStr)
        } else {
          slotMap.set(startMin, {
            startTime: minutesToTime(startMin),
            endTime: minutesToTime(endMin),
            availableStaffIds: [staffIdStr],
          })
        }
      }
    }
  }

  baseResult.slots = [...slotMap.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, slot]) => slot)

  return baseResult
}
