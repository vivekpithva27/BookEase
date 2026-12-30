import type { Request, Response } from 'express'
import {
  createHoliday,
  deleteHoliday,
  getCalendarAppointments,
  getCalendarStaffAvailability,
  getOrCreateBusinessHours,
  listHolidays,
  rescheduleAppointmentFromCalendar,
  updateBusinessHours,
} from '../services/calendar.service.js'
import type {
  CalendarRescheduleInput,
  CreateHolidayInput,
  UpdateBusinessHoursInput,
} from '../validators/calendar.validator.js'

export async function getCalendarAppointmentsHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const startDate = String(req.query.startDate ?? '')
  const endDate = String(req.query.endDate ?? '')
  const staffId =
    typeof req.query.staffId === 'string' ? req.query.staffId : undefined
  const serviceId =
    typeof req.query.serviceId === 'string' ? req.query.serviceId : undefined
  const status = typeof req.query.status === 'string' ? req.query.status : undefined
  const search = typeof req.query.search === 'string' ? req.query.search : undefined

  const result = await getCalendarAppointments(req.user!.id, {
    startDate,
    endDate,
    staffId,
    serviceId,
    status,
    search,
  })

  res.status(200).json({
    success: true,
    message: 'Calendar appointments retrieved.',
    data: result,
  })
}

export async function getCalendarAvailabilityHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const date = String(req.query.date ?? '')
  const staffId =
    typeof req.query.staffId === 'string' ? req.query.staffId : undefined

  const result = await getCalendarStaffAvailability(req.user!.id, {
    date,
    staffId,
  })

  res.status(200).json({
    success: true,
    message: 'Staff availability retrieved.',
    data: result,
  })
}

export async function getBusinessHoursHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const businessHours = await getOrCreateBusinessHours(req.user!.id)

  res.status(200).json({
    success: true,
    message: 'Business hours retrieved.',
    data: { businessHours },
  })
}

export async function updateBusinessHoursHandler(
  req: Request<unknown, unknown, UpdateBusinessHoursInput>,
  res: Response,
): Promise<void> {
  const businessHours = await updateBusinessHours(req.user!.id, req.body)

  res.status(200).json({
    success: true,
    message: 'Business hours updated successfully.',
    data: { businessHours },
  })
}

export async function listHolidaysHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const startDate =
    typeof req.query.startDate === 'string' ? req.query.startDate : undefined
  const endDate =
    typeof req.query.endDate === 'string' ? req.query.endDate : undefined
  const holidays = await listHolidays(req.user!.id, { startDate, endDate })

  res.status(200).json({
    success: true,
    message: 'Holidays retrieved.',
    data: { holidays },
  })
}

export async function createHolidayHandler(
  req: Request<unknown, unknown, CreateHolidayInput>,
  res: Response,
): Promise<void> {
  const holiday = await createHoliday(req.user!.id, req.body)

  res.status(201).json({
    success: true,
    message: 'Holiday added successfully.',
    data: { holiday },
  })
}

export async function deleteHolidayHandler(
  req: Request<{ id: string }>,
  res: Response,
): Promise<void> {
  await deleteHoliday(req.user!.id, req.params.id)

  res.status(200).json({
    success: true,
    message: 'Holiday removed successfully.',
    data: null,
  })
}

export async function calendarRescheduleHandler(
  req: Request<{ id: string }, unknown, CalendarRescheduleInput>,
  res: Response,
): Promise<void> {
  const appointment = await rescheduleAppointmentFromCalendar(
    req.user!.id,
    req.params.id,
    req.body,
  )

  res.status(200).json({
    success: true,
    message: 'Appointment rescheduled successfully.',
    data: { appointment },
  })
}
