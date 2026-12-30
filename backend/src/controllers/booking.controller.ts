import type { Request, Response } from 'express'
import { calculateAvailability } from '../services/availability.service.js'
import {
  cancelCustomerBooking,
  createCustomerBooking,
  getBookingByIdForUser,
  listBookableBusinesses,
  listBusinessAppointments,
  listBusinessBookableServices,
  listBusinessBookableStaff,
  listCustomerBookings,
  rescheduleCustomerBooking,
  updateBusinessAppointmentStatus,
} from '../services/booking.service.js'
import type { ApiResponse } from '../types/api.js'
import {
  APPOINTMENT_STATUSES,
  type AppointmentStatus,
  type AvailabilityResult,
  type SafeAppointment,
} from '../types/appointment.js'
import type {
  CancelBookingInput,
  CreateBookingInput,
  RescheduleBookingInput,
  UpdateAppointmentStatusInput,
} from '../validators/booking.validator.js'

export async function getBusinessesHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const search = typeof req.query.search === 'string' ? req.query.search : undefined
  const category =
    typeof req.query.category === 'string' ? req.query.category : undefined
  const result = await listBookableBusinesses({ search, category })

  res.status(200).json({
    success: true,
    message: 'Businesses retrieved successfully.',
    data: result,
  })
}

export async function getBusinessServicesHandler(
  req: Request<{ businessId: string }>,
  res: Response,
): Promise<void> {
  const services = await listBusinessBookableServices(req.params.businessId)

  res.status(200).json({
    success: true,
    message: 'Business services retrieved successfully.',
    data: { services },
  })
}

export async function getBusinessStaffHandler(
  req: Request<{ businessId: string }>,
  res: Response,
): Promise<void> {
  const serviceId =
    typeof req.query.serviceId === 'string' ? req.query.serviceId : undefined
  const staff = await listBusinessBookableStaff(req.params.businessId, serviceId)

  res.status(200).json({
    success: true,
    message: 'Business staff retrieved successfully.',
    data: { staff },
  })
}

export async function getAvailabilityHandler(
  req: Request,
  res: Response<ApiResponse<AvailabilityResult>>,
): Promise<void> {
  const businessId = String(req.query.businessId ?? '')
  const serviceId = String(req.query.serviceId ?? '')
  const date = String(req.query.date ?? '')
  const staffId =
    typeof req.query.staffId === 'string' ? req.query.staffId : undefined
  const excludeAppointmentId =
    typeof req.query.excludeAppointmentId === 'string'
      ? req.query.excludeAppointmentId
      : undefined

  const result = await calculateAvailability({
    businessId,
    serviceId,
    date,
    staffId,
    excludeAppointmentId,
  })

  res.status(200).json({
    success: true,
    message: 'Availability calculated successfully.',
    data: result,
  })
}

export async function createBookingHandler(
  req: Request<unknown, unknown, CreateBookingInput>,
  res: Response<ApiResponse<{ booking: SafeAppointment }>>,
): Promise<void> {
  const booking = await createCustomerBooking(req.user!, req.body)

  res.status(201).json({
    success: true,
    message: 'Appointment booked successfully.',
    data: { booking },
  })
}

export async function getMyBookingsHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const page = Number.parseInt(String(req.query.page ?? '1'), 10) || 1
  const limit = Number.parseInt(String(req.query.limit ?? '10'), 10) || 10
  const rawScope = typeof req.query.scope === 'string' ? req.query.scope : 'all'
  const scope =
    rawScope === 'upcoming' || rawScope === 'past' ? rawScope : 'all'

  const result = await listCustomerBookings(req.user!.id, {
    scope,
    page,
    limit,
  })

  res.status(200).json({
    success: true,
    message: 'Bookings retrieved successfully.',
    data: result,
  })
}

export async function getBookingByIdHandler(
  req: Request<{ id: string }>,
  res: Response<ApiResponse<{ booking: SafeAppointment }>>,
): Promise<void> {
  const booking = await getBookingByIdForUser(req.user!, req.params.id)

  res.status(200).json({
    success: true,
    message: 'Booking retrieved successfully.',
    data: { booking },
  })
}

export async function cancelBookingHandler(
  req: Request<{ id: string }, unknown, CancelBookingInput>,
  res: Response<ApiResponse<{ booking: SafeAppointment }>>,
): Promise<void> {
  const booking = await cancelCustomerBooking(
    req.user!.id,
    req.params.id,
    req.body.reason ?? '',
  )

  res.status(200).json({
    success: true,
    message: 'Appointment cancelled successfully.',
    data: { booking },
  })
}

export async function rescheduleBookingHandler(
  req: Request<{ id: string }, unknown, RescheduleBookingInput>,
  res: Response<ApiResponse<{ booking: SafeAppointment }>>,
): Promise<void> {
  const booking = await rescheduleCustomerBooking(
    req.user!.id,
    req.params.id,
    req.body,
  )

  res.status(200).json({
    success: true,
    message: 'Appointment rescheduled successfully.',
    data: { booking },
  })
}

export async function listBusinessAppointmentsHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const page = Number.parseInt(String(req.query.page ?? '1'), 10) || 1
  const limit = Number.parseInt(String(req.query.limit ?? '10'), 10) || 10
  const search = typeof req.query.search === 'string' ? req.query.search : undefined
  const rawScope = typeof req.query.scope === 'string' ? req.query.scope : 'all'
  const scope =
    rawScope === 'today' || rawScope === 'upcoming' ? rawScope : 'all'
  const rawStatus = typeof req.query.status === 'string' ? req.query.status : 'all'
  const status: AppointmentStatus | 'all' = (
    APPOINTMENT_STATUSES as readonly string[]
  ).includes(rawStatus)
    ? (rawStatus as AppointmentStatus)
    : 'all'

  const result = await listBusinessAppointments(req.user!.id, {
    search,
    status,
    scope,
    page,
    limit,
  })

  res.status(200).json({
    success: true,
    message: 'Appointments retrieved successfully.',
    data: result,
  })
}

export async function updateAppointmentStatusHandler(
  req: Request<{ id: string }, unknown, UpdateAppointmentStatusInput>,
  res: Response<ApiResponse<{ appointment: SafeAppointment }>>,
): Promise<void> {
  const appointment = await updateBusinessAppointmentStatus(
    req.user!.id,
    req.params.id,
    req.body.status,
  )

  res.status(200).json({
    success: true,
    message: `Appointment status updated to ${appointment.status}.`,
    data: { appointment },
  })
}
