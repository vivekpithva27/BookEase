import mongoose from 'mongoose'
import { AdminActivityLog } from '../models/AdminActivityLog.js'
import { Appointment } from '../models/Appointment.js'
import { Payment } from '../models/Payment.js'
import { PlatformSetting } from '../models/PlatformSetting.js'
import { Service } from '../models/Service.js'
import { Staff } from '../models/Staff.js'
import { User } from '../models/User.js'
import { USER_ROLES, type UserRole } from '../types/api.js'
import type { SafeUser } from '../types/auth.js'
import { AppError } from '../utils/AppError.js'
import type {
  UpdateBusinessStatusInput,
  UpdatePlatformSettingsInput,
  UpdateUserStatusInput,
} from '../validators/admin.validator.js'

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function logAdminAction(params: {
  admin: SafeUser
  action: string
  targetType: 'user' | 'business' | 'settings' | 'system'
  targetId: string
  reason?: string
  metadata?: Record<string, unknown>
}): Promise<void> {
  await AdminActivityLog.create({
    adminId: new mongoose.Types.ObjectId(params.admin.id),
    adminEmail: params.admin.email,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    reason: params.reason ?? '',
    metadata: params.metadata ?? {},
  })
}

export async function getAdminDashboardStats() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

  const [
    totalUsers,
    totalBusinessOwners,
    totalCustomers,
    totalBusinesses,
    activeBusinesses,
    newRegistrations,
    totalAppointments,
    revenueAgg,
    recentRegistrations,
    recentAppointments,
    recentLogs,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: USER_ROLES.BUSINESS_OWNER }),
    User.countDocuments({ role: USER_ROLES.CUSTOMER }),
    User.countDocuments({
      role: USER_ROLES.BUSINESS_OWNER,
      businessName: { $exists: true, $ne: '' },
    }),
    User.countDocuments({
      role: USER_ROLES.BUSINESS_OWNER,
      isActive: true,
      businessStatus: { $nin: ['suspended', 'inactive'] },
      businessName: { $exists: true, $ne: '' },
    }),
    User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
    Appointment.countDocuments({}),
    Payment.aggregate<{ _id: null; grossPaid: number }>([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, grossPaid: { $sum: '$amount' } } },
    ]),
    User.find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .select('fullName email role businessName isActive createdAt'),
    Appointment.find({}).sort({ createdAt: -1 }).limit(5),
    AdminActivityLog.find({}).sort({ createdAt: -1 }).limit(6),
  ])

  return {
    stats: {
      totalUsers,
      totalBusinessOwners,
      totalCustomers,
      totalBusinesses,
      activeBusinesses,
      newRegistrations,
      totalAppointments,
      grossPaymentVolume: revenueAgg[0]?.grossPaid ?? 0,
      platformRevenue: 0,
      platformCommissionConfigured: false,
      currency: 'INR',
    },
    recentRegistrations: recentRegistrations.map((u) => ({
      id: String(u._id),
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      businessName: u.businessName,
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
    })),
    recentAppointments: recentAppointments.map((a) => a.toSafeAppointment()),
    recentActivities: recentLogs.map((l) => l.toSafeLog()),
  }
}

export async function getAdminDashboardAnalytics() {
  const sixMonthsAgo = new Date()
  sixMonthsAgo.setUTCMonth(sixMonthsAgo.getUTCMonth() - 5)
  sixMonthsAgo.setUTCDate(1)
  sixMonthsAgo.setUTCHours(0, 0, 0, 0)

  const monthFmt = (year: number, month: number) =>
    `${year}-${String(month).padStart(2, '0')}`

  const [userAgg, bizAgg, apptAgg, revAgg] = await Promise.all([
    User.aggregate<{ _id: { y: number; m: number }; count: number }>([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.y': 1, '_id.m': 1 } },
    ]),
    User.aggregate<{ _id: { y: number; m: number }; count: number }>([
      {
        $match: {
          role: USER_ROLES.BUSINESS_OWNER,
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.y': 1, '_id.m': 1 } },
    ]),
    Appointment.aggregate<{ _id: { y: number; m: number }; count: number }>([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.y': 1, '_id.m': 1 } },
    ]),
    Payment.aggregate<{ _id: { y: number; m: number }; total: number }>([
      { $match: { paymentStatus: 'paid', createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.y': 1, '_id.m': 1 } },
    ]),
  ])

  return {
    userGrowth: userAgg.map((r) => ({
      label: monthFmt(r._id.y, r._id.m),
      value: r.count,
    })),
    businessGrowth: bizAgg.map((r) => ({
      label: monthFmt(r._id.y, r._id.m),
      value: r.count,
    })),
    appointmentTrends: apptAgg.map((r) => ({
      label: monthFmt(r._id.y, r._id.m),
      value: r.count,
    })),
    revenueOverview: revAgg.map((r) => ({
      label: monthFmt(r._id.y, r._id.m),
      value: r.total,
    })),
  }
}

export async function listAdminUsers(query: {
  search?: string
  role?: string
  status?: string
  page: number
  limit: number
}) {
  const filter: Record<string, unknown> = {}

  if (
    query.role &&
    query.role !== 'all' &&
    (Object.values(USER_ROLES) as string[]).includes(query.role)
  ) {
    filter.role = query.role as UserRole
  }

  if (query.status === 'active') filter.isActive = true
  if (query.status === 'suspended') filter.isActive = false

  if (query.search && query.search.trim().length > 0) {
    const pattern = new RegExp(escapeRegExp(query.search.trim()), 'i')
    filter.$or = [{ fullName: pattern }, { email: pattern }]
  }

  const page = Math.max(1, query.page)
  const limit = Math.min(50, Math.max(1, query.limit))
  const skip = (page - 1) * limit

  const [docs, totalItems] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ])

  const totalPages = Math.max(1, Math.ceil(totalItems / limit))
  return {
    users: docs.map((d) => d.toSafeUser()),
    pagination: {
      page: Math.min(page, totalPages),
      limit,
      totalItems,
      totalPages,
    },
  }
}

export async function getAdminUserById(userId: string) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError('Invalid user identifier.', 400)
  }
  const user = await User.findById(userId)
  if (!user) throw new AppError('User not found.', 404)
  return user.toSafeUser()
}

export async function updateAdminUserStatus(
  admin: SafeUser,
  userId: string,
  input: UpdateUserStatusInput,
) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError('Invalid user identifier.', 400)
  }
  if (userId === admin.id && !input.isActive) {
    throw new AppError(
      'You cannot suspend your own administrator account.',
      400,
    )
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { isActive: input.isActive } },
    { returnDocument: 'after' },
  )

  if (!user) throw new AppError('User not found.', 404)

  await logAdminAction({
    admin,
    action: input.isActive ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
    targetType: 'user',
    targetId: userId,
    reason: input.reason,
    metadata: { email: user.email, role: user.role },
  })

  return user.toSafeUser()
}

export async function listAdminBusinesses(query: {
  search?: string
  status?: string
  page: number
  limit: number
}) {
  const filter: Record<string, unknown> = {
    role: USER_ROLES.BUSINESS_OWNER,
  }

  if (query.status && query.status !== 'all') {
    if (query.status === 'active') {
      filter.isActive = true
      filter.businessStatus = { $nin: ['suspended', 'inactive'] }
    } else {
      filter.businessStatus = query.status
    }
  }

  if (query.search && query.search.trim().length > 0) {
    const pattern = new RegExp(escapeRegExp(query.search.trim()), 'i')
    filter.$or = [
      { businessName: pattern },
      { fullName: pattern },
      { email: pattern },
    ]
  }

  const page = Math.max(1, query.page)
  const limit = Math.min(50, Math.max(1, query.limit))
  const skip = (page - 1) * limit

  const [docs, totalItems] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ])

  const totalPages = Math.max(1, Math.ceil(totalItems / limit))
  return {
    businesses: docs.map((d) => ({
      id: String(d._id),
      businessName: d.businessName ?? `${d.fullName}'s Business`,
      businessType: d.businessType ?? 'Service Business',
      businessLocation: d.businessLocation ?? '',
      businessStatus: d.businessStatus ?? 'active',
      businessStatusReason: d.businessStatusReason ?? '',
      ownerName: d.fullName,
      ownerEmail: d.email,
      ownerPhone: d.phone,
      isActive: d.isActive,
      createdAt: d.createdAt.toISOString(),
    })),
    pagination: {
      page: Math.min(page, totalPages),
      limit,
      totalItems,
      totalPages,
    },
  }
}

export async function getAdminBusinessById(businessId: string) {
  if (!mongoose.isValidObjectId(businessId)) {
    throw new AppError('Invalid business identifier.', 400)
  }

  const owner = await User.findOne({
    _id: businessId,
    role: USER_ROLES.BUSINESS_OWNER,
  })
  if (!owner) throw new AppError('Business not found.', 404)

  const workspaceId = owner._id
  const [services, staff, totalAppointments, completedAppointments] =
    await Promise.all([
      Service.find({ workspaceId, isArchived: false }).sort({ createdAt: -1 }),
      Staff.find({ workspaceId, isArchived: false }).sort({ createdAt: -1 }),
      Appointment.countDocuments({ workspaceId }),
      Appointment.countDocuments({ workspaceId, status: 'completed' }),
    ])

  return {
    business: {
      id: String(owner._id),
      businessName: owner.businessName ?? `${owner.fullName}'s Business`,
      businessType: owner.businessType ?? 'Service Business',
      businessLocation: owner.businessLocation ?? '',
      businessStatus: owner.businessStatus ?? 'active',
      businessStatusReason: owner.businessStatusReason ?? '',
      ownerName: owner.fullName,
      ownerEmail: owner.email,
      ownerPhone: owner.phone,
      isActive: owner.isActive,
      createdAt: owner.createdAt.toISOString(),
    },
    services: services.map((s) => s.toSafeService()),
    staff: staff.map((s) => s.toSafeStaff()),
    appointmentStats: {
      total: totalAppointments,
      completed: completedAppointments,
    },
  }
}

export async function updateAdminBusinessStatus(
  admin: SafeUser,
  businessId: string,
  input: UpdateBusinessStatusInput,
) {
  if (!mongoose.isValidObjectId(businessId)) {
    throw new AppError('Invalid business identifier.', 400)
  }

  const updated = await User.findOneAndUpdate(
    { _id: businessId, role: USER_ROLES.BUSINESS_OWNER },
    {
      $set: {
        businessStatus: input.businessStatus,
        businessStatusReason: input.reason,
      },
    },
    { returnDocument: 'after' },
  )

  if (!updated) throw new AppError('Business not found.', 404)

  await logAdminAction({
    admin,
    action: `BUSINESS_${input.businessStatus.toUpperCase()}`,
    targetType: 'business',
    targetId: businessId,
    reason: input.reason,
    metadata: { businessName: updated.businessName, ownerEmail: updated.email },
  })

  return {
    id: String(updated._id),
    businessName: updated.businessName ?? `${updated.fullName}'s Business`,
    businessStatus: updated.businessStatus ?? 'active',
    businessStatusReason: updated.businessStatusReason ?? '',
  }
}

export async function listAdminAppointments(query: {
  search?: string
  status?: string
  date?: string
  page: number
  limit: number
}) {
  const filter: Record<string, unknown> = {}
  if (query.status && query.status !== 'all') filter.status = query.status
  if (query.date) filter.appointmentDate = query.date

  if (query.search && query.search.trim().length > 0) {
    const trimmed = query.search.trim()
    const pattern = new RegExp(escapeRegExp(trimmed), 'i')
    const orClauses: Record<string, unknown>[] = [
      { 'customerDetails.fullName': pattern },
      { 'businessSnapshot.businessName': pattern },
      { 'serviceSnapshot.name': pattern },
    ]
    if (mongoose.isValidObjectId(trimmed)) {
      orClauses.push({ _id: new mongoose.Types.ObjectId(trimmed) })
    }
    filter.$or = orClauses
  }

  const page = Math.max(1, query.page)
  const limit = Math.min(50, Math.max(1, query.limit))
  const skip = (page - 1) * limit

  const [docs, totalItems] = await Promise.all([
    Appointment.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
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

export async function getAdminAppointmentById(appointmentId: string) {
  if (!mongoose.isValidObjectId(appointmentId)) {
    throw new AppError('Invalid appointment identifier.', 400)
  }
  const appt = await Appointment.findById(appointmentId)
  if (!appt) throw new AppError('Appointment not found.', 404)
  return appt.toSafeAppointment()
}

export async function listAdminPayments(query: {
  status?: string
  page: number
  limit: number
}) {
  const filter: Record<string, unknown> = {}
  if (query.status && query.status !== 'all') filter.paymentStatus = query.status

  const page = Math.max(1, query.page)
  const limit = Math.min(50, Math.max(1, query.limit))
  const skip = (page - 1) * limit

  const [docs, totalItems] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Payment.countDocuments(filter),
  ])

  const totalPages = Math.max(1, Math.ceil(totalItems / limit))
  return {
    payments: docs.map((d) => d.toSafePayment()),
    pagination: {
      page: Math.min(page, totalPages),
      limit,
      totalItems,
      totalPages,
    },
  }
}

export async function getAdminPaymentAnalytics() {
  const agg = await Payment.aggregate<{
    _id: string
    totalAmount: number
    totalRefunded: number
    count: number
  }>([
    {
      $group: {
        _id: '$paymentStatus',
        totalAmount: { $sum: '$amount' },
        totalRefunded: { $sum: '$refundAmount' },
        count: { $sum: 1 },
      },
    },
  ])

  let successfulVolume = 0
  let successfulCount = 0
  let failedVolume = 0
  let failedCount = 0
  let pendingVolume = 0
  let pendingCount = 0
  let refundVolume = 0

  for (const row of agg) {
    if (row._id === 'paid') {
      successfulVolume += row.totalAmount
      successfulCount += row.count
    } else if (row._id === 'failed') {
      failedVolume += row.totalAmount
      failedCount += row.count
    } else if (row._id === 'pending') {
      pendingVolume += row.totalAmount
      pendingCount += row.count
    } else if (row._id === 'refunded' || row._id === 'partially_refunded') {
      refundVolume += row.totalRefunded || row.totalAmount
    }
  }

  return {
    grossPaymentVolume: successfulVolume,
    successfulCount,
    failedVolume,
    failedCount,
    pendingVolume,
    pendingCount,
    refundVolume,
    platformRevenue: 0,
    platformCommissionConfigured: false,
    currency: 'INR',
  }
}

export async function listAdminActivityLogs(query: {
  page: number
  limit: number
}) {
  const page = Math.max(1, query.page)
  const limit = Math.min(50, Math.max(1, query.limit))
  const skip = (page - 1) * limit

  const [docs, totalItems] = await Promise.all([
    AdminActivityLog.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit),
    AdminActivityLog.countDocuments({}),
  ])

  const totalPages = Math.max(1, Math.ceil(totalItems / limit))
  return {
    logs: docs.map((d) => d.toSafeLog()),
    pagination: {
      page: Math.min(page, totalPages),
      limit,
      totalItems,
      totalPages,
    },
  }
}

export async function getOrCreatePlatformSettings() {
  let doc = await PlatformSetting.findOne({ key: 'platform' })
  if (!doc) {
    doc = await PlatformSetting.create({ key: 'platform' })
  }
  return doc.toSafeSetting()
}

export async function updatePlatformSettings(
  admin: SafeUser,
  input: UpdatePlatformSettingsInput,
) {
  const updated = await PlatformSetting.findOneAndUpdate(
    { key: 'platform' },
    { $set: input },
    { upsert: true, returnDocument: 'after', runValidators: true },
  )

  await logAdminAction({
    admin,
    action: 'PLATFORM_SETTINGS_UPDATED',
    targetType: 'settings',
    targetId: 'platform',
    metadata: {
      platformName: input.platformName,
      maintenanceMode: input.maintenanceMode,
    },
  })

  return updated.toSafeSetting()
}
