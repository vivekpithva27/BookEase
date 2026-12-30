import type { Request, Response } from 'express'
import {
  getAdminAppointmentById,
  getAdminBusinessById,
  getAdminDashboardAnalytics,
  getAdminDashboardStats,
  getAdminPaymentAnalytics,
  getAdminUserById,
  getOrCreatePlatformSettings,
  listAdminActivityLogs,
  listAdminAppointments,
  listAdminBusinesses,
  listAdminPayments,
  listAdminUsers,
  updateAdminBusinessStatus,
  updateAdminUserStatus,
  updatePlatformSettings,
} from '../services/admin.service.js'
import type {
  UpdateBusinessStatusInput,
  UpdatePlatformSettingsInput,
  UpdateUserStatusInput,
} from '../validators/admin.validator.js'

export async function getAdminStatsHandler(
  _req: Request,
  res: Response,
): Promise<void> {
  const data = await getAdminDashboardStats()
  res.status(200).json({
    success: true,
    message: 'Admin dashboard stats retrieved.',
    data,
  })
}

export async function getAdminAnalyticsHandler(
  _req: Request,
  res: Response,
): Promise<void> {
  const data = await getAdminDashboardAnalytics()
  res.status(200).json({
    success: true,
    message: 'Admin analytics retrieved.',
    data,
  })
}

export async function listAdminUsersHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const page = Number.parseInt(String(req.query.page ?? '1'), 10) || 1
  const limit = Number.parseInt(String(req.query.limit ?? '10'), 10) || 10
  const search = typeof req.query.search === 'string' ? req.query.search : undefined
  const role = typeof req.query.role === 'string' ? req.query.role : undefined
  const status = typeof req.query.status === 'string' ? req.query.status : undefined

  const data = await listAdminUsers({ search, role, status, page, limit })
  res.status(200).json({ success: true, message: 'Users retrieved.', data })
}

export async function getAdminUserByIdHandler(
  req: Request<{ id: string }>,
  res: Response,
): Promise<void> {
  const user = await getAdminUserById(req.params.id)
  res.status(200).json({
    success: true,
    message: 'User retrieved.',
    data: { user },
  })
}

export async function updateAdminUserStatusHandler(
  req: Request<{ id: string }, unknown, UpdateUserStatusInput>,
  res: Response,
): Promise<void> {
  const user = await updateAdminUserStatus(req.user!, req.params.id, req.body)
  res.status(200).json({
    success: true,
    message: `User ${user.isActive ? 'activated' : 'suspended'}.`,
    data: { user },
  })
}

export async function listAdminBusinessesHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const page = Number.parseInt(String(req.query.page ?? '1'), 10) || 1
  const limit = Number.parseInt(String(req.query.limit ?? '10'), 10) || 10
  const search = typeof req.query.search === 'string' ? req.query.search : undefined
  const status = typeof req.query.status === 'string' ? req.query.status : undefined

  const data = await listAdminBusinesses({ search, status, page, limit })
  res.status(200).json({ success: true, message: 'Businesses retrieved.', data })
}

export async function getAdminBusinessByIdHandler(
  req: Request<{ id: string }>,
  res: Response,
): Promise<void> {
  const data = await getAdminBusinessById(req.params.id)
  res.status(200).json({ success: true, message: 'Business retrieved.', data })
}

export async function updateAdminBusinessStatusHandler(
  req: Request<{ id: string }, unknown, UpdateBusinessStatusInput>,
  res: Response,
): Promise<void> {
  const business = await updateAdminBusinessStatus(
    req.user!,
    req.params.id,
    req.body,
  )
  res.status(200).json({
    success: true,
    message: `Business status updated to ${business.businessStatus}.`,
    data: { business },
  })
}

export async function listAdminAppointmentsHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const page = Number.parseInt(String(req.query.page ?? '1'), 10) || 1
  const limit = Number.parseInt(String(req.query.limit ?? '10'), 10) || 10
  const search = typeof req.query.search === 'string' ? req.query.search : undefined
  const status = typeof req.query.status === 'string' ? req.query.status : undefined
  const date = typeof req.query.date === 'string' ? req.query.date : undefined

  const data = await listAdminAppointments({ search, status, date, page, limit })
  res.status(200).json({
    success: true,
    message: 'Appointments retrieved.',
    data,
  })
}

export async function getAdminAppointmentByIdHandler(
  req: Request<{ id: string }>,
  res: Response,
): Promise<void> {
  const appointment = await getAdminAppointmentById(req.params.id)
  res.status(200).json({
    success: true,
    message: 'Appointment retrieved.',
    data: { appointment },
  })
}

export async function listAdminPaymentsHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const page = Number.parseInt(String(req.query.page ?? '1'), 10) || 1
  const limit = Number.parseInt(String(req.query.limit ?? '10'), 10) || 10
  const status = typeof req.query.status === 'string' ? req.query.status : undefined

  const data = await listAdminPayments({ status, page, limit })
  res.status(200).json({ success: true, message: 'Payments retrieved.', data })
}

export async function getAdminPaymentAnalyticsHandler(
  _req: Request,
  res: Response,
): Promise<void> {
  const data = await getAdminPaymentAnalytics()
  res.status(200).json({
    success: true,
    message: 'Payment analytics retrieved.',
    data,
  })
}

export async function listAdminActivityLogsHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const page = Number.parseInt(String(req.query.page ?? '1'), 10) || 1
  const limit = Number.parseInt(String(req.query.limit ?? '15'), 10) || 15

  const data = await listAdminActivityLogs({ page, limit })
  res.status(200).json({
    success: true,
    message: 'Activity logs retrieved.',
    data,
  })
}

export async function getAdminSettingsHandler(
  _req: Request,
  res: Response,
): Promise<void> {
  const settings = await getOrCreatePlatformSettings()
  res.status(200).json({
    success: true,
    message: 'Platform settings retrieved.',
    data: { settings },
  })
}

export async function updateAdminSettingsHandler(
  req: Request<unknown, unknown, UpdatePlatformSettingsInput>,
  res: Response,
): Promise<void> {
  const settings = await updatePlatformSettings(req.user!, req.body)
  res.status(200).json({
    success: true,
    message: 'Platform settings updated.',
    data: { settings },
  })
}
