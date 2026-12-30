import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { Service } from '../models/Service.js'
import { Staff, buildDefaultWorkingHours } from '../models/Staff.js'
import { User } from '../models/User.js'
import type { SafeUser } from '../types/auth.js'
import type {
  DayWorkingHours,
  SafeStaff,
  StaffListQuery,
  StaffListResult,
  StaffProfileDetails,
  StaffStatus,
} from '../types/staff.js'
import { AppError } from '../utils/AppError.js'
import { generateResetToken, hashResetToken } from '../utils/crypto.js'
import { sendStaffInvitationEmail } from '../utils/email.js'
import type {
  CreateStaffInput,
  UpdateStaffInput,
} from '../validators/staff.validator.js'

const INVITATION_EXPIRES_MS = 7 * 24 * 60 * 60 * 1000

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function assertValidStaffId(id: string): void {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid staff identifier.', 400)
  }
}

async function validateAssignedServices(
  ownerObjectId: mongoose.Types.ObjectId,
  serviceIds: string[],
): Promise<mongoose.Types.ObjectId[]> {
  const uniqueIds = [...new Set(serviceIds.filter(Boolean))]
  if (uniqueIds.length === 0) return []

  for (const id of uniqueIds) {
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(
        'One or more assigned services have an invalid identifier.',
        400,
        { assignedServices: 'Invalid service selection.' },
      )
    }
  }

  const objectIds = uniqueIds.map((id) => new mongoose.Types.ObjectId(id))
  const foundCount = await Service.countDocuments({
    _id: { $in: objectIds },
    businessOwnerId: ownerObjectId,
    workspaceId: ownerObjectId,
    isArchived: false,
  })

  if (foundCount !== objectIds.length) {
    throw new AppError(
      'One or more assigned services were not found in your workspace.',
      400,
      { assignedServices: 'Selected services must belong to your business.' },
    )
  }

  return objectIds
}

async function getStaffAppointmentSummary(staffId: mongoose.Types.ObjectId): Promise<{
  hasAppointments: boolean
  appointmentStats: StaffProfileDetails['appointmentStats']
  upcomingAppointments: StaffProfileDetails['upcomingAppointments']
  recentHistory: StaffProfileDetails['recentHistory']
}> {
  const empty = {
    hasAppointments: false,
    appointmentStats: { total: 0, upcoming: 0, completed: 0, cancelled: 0 },
    upcomingAppointments: [],
    recentHistory: [],
  }

  const db = mongoose.connection.db
  if (!db) return empty

  const collections = await db
    .listCollections({ name: 'appointments' })
    .toArray()
  if (collections.length === 0) return empty

  const col = db.collection('appointments')
  const total = await col.countDocuments({ staffId })
  if (total === 0) return empty

  const [upcoming, completed, cancelled] = await Promise.all([
    col.countDocuments({ staffId, status: { $in: ['pending', 'confirmed'] } }),
    col.countDocuments({ staffId, status: 'completed' }),
    col.countDocuments({ staffId, status: 'cancelled' }),
  ])

  const [upcomingDocs, historyDocs] = await Promise.all([
    col
      .find({ staffId, status: { $in: ['pending', 'confirmed'] } })
      .sort({ appointmentDate: 1, startTime: 1 })
      .limit(5)
      .toArray(),
    col
      .find({ staffId, status: { $in: ['completed', 'cancelled', 'rejected'] } })
      .sort({ updatedAt: -1 })
      .limit(5)
      .toArray(),
  ])

  const mapDoc = (doc: Record<string, unknown>) => {
    const customer = doc.customerDetails as { fullName?: string } | undefined
    const svc = doc.serviceSnapshot as { name?: string } | undefined
    return {
      id: String(doc._id),
      customerName: String(customer?.fullName ?? doc.customerName ?? 'Customer'),
      serviceName: String(svc?.name ?? doc.serviceName ?? 'Service'),
      date: String(doc.appointmentDate ?? doc.date ?? ''),
      time: String(doc.startTime ?? doc.time ?? ''),
      status: String(doc.status ?? 'pending'),
    }
  }

  return {
    hasAppointments: true,
    appointmentStats: { total, upcoming, completed, cancelled },
    upcomingAppointments: upcomingDocs.map(mapDoc),
    recentHistory: historyDocs.map(mapDoc),
  }
}

async function issueStaffInvitation(
  staffId: mongoose.Types.ObjectId,
  owner: SafeUser,
): Promise<{ emailSent: boolean }> {
  const staff = await Staff.findById(staffId).select(
    '+invitationTokenHash +invitationExpiresAt',
  )
  if (!staff || staff.isArchived) {
    throw new AppError('Staff member not found.', 404)
  }

  const { rawToken, tokenHash } = generateResetToken()
  staff.invitationTokenHash = tokenHash
  staff.invitationExpiresAt = new Date(Date.now() + INVITATION_EXPIRES_MS)
  staff.invitationStatus = 'pending'
  staff.invitationSentAt = new Date()
  await staff.save()

  const ownerDoc = await User.findById(owner.id).lean()
  const businessName =
    ownerDoc?.businessName ?? owner.businessName ?? `${owner.fullName}'s Business`
  const acceptUrl = `${env.frontendUrl}/staff-invite?token=${encodeURIComponent(rawToken)}`

  const emailSent = await sendStaffInvitationEmail({
    to: staff.email,
    staffName: staff.fullName,
    businessName,
    acceptUrl,
  })

  return { emailSent }
}

export async function createStaffMember(
  owner: SafeUser,
  input: CreateStaffInput,
): Promise<{ staff: SafeStaff; emailSent: boolean }> {
  const ownerObjectId = new mongoose.Types.ObjectId(owner.id)

  const duplicate = await Staff.findOne({
    workspaceId: ownerObjectId,
    email: input.email,
    isArchived: false,
  }).lean()

  if (duplicate) {
    throw new AppError(
      'A staff member with this email already exists in your workspace.',
      409,
      { email: 'A staff member with this email already exists.' },
    )
  }

  const validatedServices = await validateAssignedServices(
    ownerObjectId,
    input.assignedServices,
  )

  const created = await Staff.create({
    businessOwnerId: ownerObjectId,
    workspaceId: ownerObjectId,
    fullName: input.fullName,
    email: input.email,
    phone: input.phone,
    profileImage: input.profileImage,
    jobTitle: input.jobTitle,
    description: input.description,
    assignedServices: validatedServices,
    workingHours: buildDefaultWorkingHours(),
    status: input.status,
  })

  let emailSent = false
  if (input.sendInvite) {
    const inviteRes = await issueStaffInvitation(created._id, owner)
    emailSent = inviteRes.emailSent
  }

  const populated = await Staff.findById(created._id).populate(
    'assignedServices',
    'name category duration status',
  )

  return {
    staff: populated!.toSafeStaff(),
    emailSent,
  }
}

export async function listStaffMembers(
  ownerId: string,
  query: StaffListQuery,
): Promise<StaffListResult> {
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)
  const baseScope = {
    businessOwnerId: ownerObjectId,
    workspaceId: ownerObjectId,
    isArchived: false,
  }

  const filter: Record<string, unknown> = { ...baseScope }

  if (query.status && query.status !== 'all') {
    filter.status = query.status
  }

  if (query.role && query.role !== 'all') {
    filter.jobTitle = query.role
  }

  if (query.search && query.search.trim().length > 0) {
    const pattern = new RegExp(escapeRegExp(query.search.trim()), 'i')
    filter.$or = [
      { fullName: pattern },
      { email: pattern },
      { phone: pattern },
      { jobTitle: pattern },
    ]
  }

  const page = Math.max(1, query.page)
  const limit = Math.min(50, Math.max(1, query.limit))
  const skip = (page - 1) * limit

  const [staffDocs, totalItems, totalCount, activeCount, inactiveCount, roles] =
    await Promise.all([
      Staff.find(filter)
        .populate('assignedServices', 'name category duration status')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Staff.countDocuments(filter),
      Staff.countDocuments(baseScope),
      Staff.countDocuments({ ...baseScope, status: 'active' }),
      Staff.countDocuments({ ...baseScope, status: 'inactive' }),
      Staff.distinct('jobTitle', baseScope),
    ])

  const totalPages = Math.max(1, Math.ceil(totalItems / limit))

  return {
    staff: staffDocs.map((doc) => doc.toSafeStaff()),
    pagination: {
      page: Math.min(page, totalPages),
      limit,
      totalItems,
      totalPages,
    },
    stats: {
      total: totalCount,
      active: activeCount,
      inactive: inactiveCount,
    },
    roles: (roles as string[])
      .filter((r) => typeof r === 'string' && r.trim().length > 0)
      .sort((a, b) => a.localeCompare(b)),
  }
}

export async function getStaffProfile(
  ownerId: string,
  staffId: string,
): Promise<StaffProfileDetails> {
  assertValidStaffId(staffId)
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)

  const staff = await Staff.findOne({
    _id: staffId,
    businessOwnerId: ownerObjectId,
    workspaceId: ownerObjectId,
    isArchived: false,
  }).populate('assignedServices', 'name category duration status')

  if (!staff) {
    throw new AppError('Staff member not found.', 404)
  }

  const summary = await getStaffAppointmentSummary(staff._id)

  return {
    staff: staff.toSafeStaff(),
    appointmentStats: summary.appointmentStats,
    upcomingAppointments: summary.upcomingAppointments,
    recentHistory: summary.recentHistory,
  }
}

export async function updateStaffMember(
  ownerId: string,
  staffId: string,
  input: UpdateStaffInput,
): Promise<SafeStaff> {
  assertValidStaffId(staffId)
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)

  const duplicate = await Staff.findOne({
    _id: { $ne: staffId },
    workspaceId: ownerObjectId,
    email: input.email,
    isArchived: false,
  }).lean()

  if (duplicate) {
    throw new AppError(
      'Another staff member in your workspace already uses this email.',
      409,
      { email: 'Email already used by another staff member.' },
    )
  }

  const validatedServices = await validateAssignedServices(
    ownerObjectId,
    input.assignedServices,
  )

  const updated = await Staff.findOneAndUpdate(
    {
      _id: staffId,
      businessOwnerId: ownerObjectId,
      workspaceId: ownerObjectId,
      isArchived: false,
    },
    {
      $set: {
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        profileImage: input.profileImage,
        jobTitle: input.jobTitle,
        description: input.description,
        assignedServices: validatedServices,
        status: input.status,
      },
    },
    { returnDocument: 'after', runValidators: true },
  ).populate('assignedServices', 'name category duration status')

  if (!updated) {
    throw new AppError('Staff member not found.', 404)
  }

  return updated.toSafeStaff()
}

export async function updateStaffStatus(
  ownerId: string,
  staffId: string,
  status: StaffStatus,
): Promise<SafeStaff> {
  assertValidStaffId(staffId)
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)

  const updated = await Staff.findOneAndUpdate(
    {
      _id: staffId,
      businessOwnerId: ownerObjectId,
      workspaceId: ownerObjectId,
      isArchived: false,
    },
    { $set: { status } },
    { returnDocument: 'after', runValidators: true },
  ).populate('assignedServices', 'name category duration status')

  if (!updated) {
    throw new AppError('Staff member not found.', 404)
  }

  return updated.toSafeStaff()
}

export async function updateStaffWorkingHours(
  ownerId: string,
  staffId: string,
  workingHours: DayWorkingHours[],
): Promise<SafeStaff> {
  assertValidStaffId(staffId)
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)

  const normalized = workingHours.map((day) => ({
    day: day.day,
    isAvailable: day.isAvailable,
    intervals: day.isAvailable
      ? [...day.intervals].sort((a, b) => a.startTime.localeCompare(b.startTime))
      : [],
    breaks: day.isAvailable
      ? [...day.breaks].sort((a, b) => a.startTime.localeCompare(b.startTime))
      : [],
  }))

  const updated = await Staff.findOneAndUpdate(
    {
      _id: staffId,
      businessOwnerId: ownerObjectId,
      workspaceId: ownerObjectId,
      isArchived: false,
    },
    { $set: { workingHours: normalized } },
    { returnDocument: 'after', runValidators: true },
  ).populate('assignedServices', 'name category duration status')

  if (!updated) {
    throw new AppError('Staff member not found.', 404)
  }

  return updated.toSafeStaff()
}

export async function sendStaffInvite(
  owner: SafeUser,
  staffId: string,
): Promise<{ staff: SafeStaff; emailSent: boolean }> {
  assertValidStaffId(staffId)
  const ownerObjectId = new mongoose.Types.ObjectId(owner.id)

  const staff = await Staff.findOne({
    _id: staffId,
    businessOwnerId: ownerObjectId,
    workspaceId: ownerObjectId,
    isArchived: false,
  })

  if (!staff) {
    throw new AppError('Staff member not found.', 404)
  }

  const { emailSent } = await issueStaffInvitation(staff._id, owner)
  const populated = await Staff.findById(staff._id).populate(
    'assignedServices',
    'name category duration status',
  )

  return {
    staff: populated!.toSafeStaff(),
    emailSent,
  }
}

export async function verifyStaffInvitationToken(
  rawToken: string,
): Promise<{ valid: boolean; staffName?: string }> {
  if (!rawToken || rawToken.length < 16) {
    return { valid: false }
  }

  const tokenHash = hashResetToken(rawToken)
  const staff = await Staff.findOne({
    invitationTokenHash: tokenHash,
    invitationExpiresAt: { $gt: new Date() },
    isArchived: false,
  }).lean()

  if (!staff) return { valid: false }
  return { valid: true, staffName: staff.fullName }
}

export async function acceptStaffInvitation(rawToken: string): Promise<void> {
  const tokenHash = hashResetToken(rawToken)
  const staff = await Staff.findOne({
    invitationTokenHash: tokenHash,
    invitationExpiresAt: { $gt: new Date() },
    isArchived: false,
  }).select('+invitationTokenHash +invitationExpiresAt')

  if (!staff) {
    throw new AppError('This invitation link is invalid or has expired.', 400)
  }

  staff.invitationStatus = 'accepted'
  staff.invitationAcceptedAt = new Date()
  staff.invitationTokenHash = undefined
  staff.invitationExpiresAt = undefined
  await staff.save()
}

export async function removeOrArchiveStaff(
  ownerId: string,
  staffId: string,
): Promise<{ action: 'deleted' | 'archived'; id: string; staff?: SafeStaff }> {
  assertValidStaffId(staffId)
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)

  const staff = await Staff.findOne({
    _id: staffId,
    businessOwnerId: ownerObjectId,
    workspaceId: ownerObjectId,
    isArchived: false,
  }).populate('assignedServices', 'name category duration status')

  if (!staff) {
    throw new AppError('Staff member not found.', 404)
  }

  const summary = await getStaffAppointmentSummary(staff._id)
  if (summary.hasAppointments) {
    staff.status = 'inactive'
    staff.isArchived = true
    staff.archivedAt = new Date()
    await staff.save()

    return {
      action: 'archived',
      id: String(staff._id),
      staff: staff.toSafeStaff(),
    }
  }

  await staff.deleteOne()
  return {
    action: 'deleted',
    id: String(staff._id),
  }
}
