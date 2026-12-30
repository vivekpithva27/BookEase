import type { Request, Response } from 'express'
import {
  acceptStaffInvitation,
  createStaffMember,
  getStaffProfile,
  listStaffMembers,
  removeOrArchiveStaff,
  sendStaffInvite,
  updateStaffMember,
  updateStaffStatus,
  updateStaffWorkingHours,
  verifyStaffInvitationToken,
} from '../services/staff.service.js'
import type { ApiResponse } from '../types/api.js'
import type {
  SafeStaff,
  StaffListResult,
  StaffProfileDetails,
  StaffStatus,
} from '../types/staff.js'
import type {
  CreateStaffInput,
  UpdateStaffInput,
  UpdateStaffStatusInput,
  UpdateWorkingHoursInput,
} from '../validators/staff.validator.js'

export async function createStaffHandler(
  req: Request<unknown, unknown, CreateStaffInput>,
  res: Response<ApiResponse<{ staff: SafeStaff; emailSent: boolean }>>,
): Promise<void> {
  const result = await createStaffMember(req.user!, req.body)

  res.status(201).json({
    success: true,
    message: req.body.sendInvite
      ? 'Staff member added and invitation prepared.'
      : 'Staff member added successfully.',
    data: result,
  })
}

export async function listStaffHandler(
  req: Request,
  res: Response<ApiResponse<StaffListResult>>,
): Promise<void> {
  const page = Number.parseInt(String(req.query.page ?? '1'), 10) || 1
  const limit = Number.parseInt(String(req.query.limit ?? '10'), 10) || 10
  const search = typeof req.query.search === 'string' ? req.query.search : undefined
  const role = typeof req.query.role === 'string' ? req.query.role : undefined
  const rawStatus = typeof req.query.status === 'string' ? req.query.status : 'all'
  const status: StaffStatus | 'all' =
    rawStatus === 'active' || rawStatus === 'inactive' ? rawStatus : 'all'

  const result = await listStaffMembers(req.user!.id, {
    search,
    role,
    status,
    page,
    limit,
  })

  res.status(200).json({
    success: true,
    message: 'Staff members retrieved successfully.',
    data: result,
  })
}

export async function getStaffProfileHandler(
  req: Request<{ id: string }>,
  res: Response<ApiResponse<StaffProfileDetails>>,
): Promise<void> {
  const profile = await getStaffProfile(req.user!.id, req.params.id)

  res.status(200).json({
    success: true,
    message: 'Staff profile retrieved successfully.',
    data: profile,
  })
}

export async function updateStaffHandler(
  req: Request<{ id: string }, unknown, UpdateStaffInput>,
  res: Response<ApiResponse<{ staff: SafeStaff }>>,
): Promise<void> {
  const staff = await updateStaffMember(req.user!.id, req.params.id, req.body)

  res.status(200).json({
    success: true,
    message: 'Staff member updated successfully.',
    data: { staff },
  })
}

export async function updateStaffStatusHandler(
  req: Request<{ id: string }, unknown, UpdateStaffStatusInput>,
  res: Response<ApiResponse<{ staff: SafeStaff }>>,
): Promise<void> {
  const staff = await updateStaffStatus(
    req.user!.id,
    req.params.id,
    req.body.status,
  )

  res.status(200).json({
    success: true,
    message: `Staff member ${staff.status === 'active' ? 'activated' : 'deactivated'} successfully.`,
    data: { staff },
  })
}

export async function updateStaffWorkingHoursHandler(
  req: Request<{ id: string }, unknown, UpdateWorkingHoursInput>,
  res: Response<ApiResponse<{ staff: SafeStaff }>>,
): Promise<void> {
  const staff = await updateStaffWorkingHours(
    req.user!.id,
    req.params.id,
    req.body.workingHours,
  )

  res.status(200).json({
    success: true,
    message: 'Working hours updated successfully.',
    data: { staff },
  })
}

export async function sendStaffInviteHandler(
  req: Request<{ id: string }>,
  res: Response<ApiResponse<{ staff: SafeStaff; emailSent: boolean }>>,
): Promise<void> {
  const result = await sendStaffInvite(req.user!, req.params.id)

  res.status(200).json({
    success: true,
    message: result.emailSent
      ? 'Invitation email sent.'
      : 'Invitation token generated (SMTP not configured in this environment).',
    data: result,
  })
}

export async function verifyStaffInviteHandler(
  req: Request<{ token: string }>,
  res: Response<ApiResponse<{ valid: boolean; staffName?: string }>>,
): Promise<void> {
  const result = await verifyStaffInvitationToken(req.params.token)

  res.status(200).json({
    success: true,
    message: result.valid
      ? 'Invitation token is valid.'
      : 'Invitation token is invalid or expired.',
    data: result,
  })
}

export async function acceptStaffInviteHandler(
  req: Request<unknown, unknown, { token: string }>,
  res: Response<ApiResponse<null>>,
): Promise<void> {
  await acceptStaffInvitation(req.body.token)

  res.status(200).json({
    success: true,
    message: 'Staff invitation accepted.',
    data: null,
  })
}

export async function deleteStaffHandler(
  req: Request<{ id: string }>,
  res: Response<
    ApiResponse<{ action: 'deleted' | 'archived'; id: string; staff?: SafeStaff }>
  >,
): Promise<void> {
  const result = await removeOrArchiveStaff(req.user!.id, req.params.id)

  res.status(200).json({
    success: true,
    message:
      result.action === 'archived'
        ? 'Staff member has appointment history and was safely archived.'
        : 'Staff member removed successfully.',
    data: result,
  })
}
