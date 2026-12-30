import type { Request, Response } from 'express'
import {
  createService,
  deleteOrArchiveService,
  getServiceById,
  listServices,
  updateService,
  updateServiceStatus,
} from '../services/service.service.js'
import type { ApiResponse } from '../types/api.js'
import type {
  SafeService,
  ServiceListResult,
  ServiceStatus,
} from '../types/service.js'
import type {
  CreateServiceInput,
  UpdateServiceInput,
  UpdateServiceStatusInput,
} from '../validators/service.validator.js'

export async function createServiceHandler(
  req: Request<unknown, unknown, CreateServiceInput>,
  res: Response<ApiResponse<{ service: SafeService }>>,
): Promise<void> {
  const service = await createService(req.user!.id, req.body)

  res.status(201).json({
    success: true,
    message: 'Service created successfully.',
    data: { service },
  })
}

export async function listServicesHandler(
  req: Request,
  res: Response<ApiResponse<ServiceListResult>>,
): Promise<void> {
  const page = Number.parseInt(String(req.query.page ?? '1'), 10) || 1
  const limit = Number.parseInt(String(req.query.limit ?? '10'), 10) || 10
  const search = typeof req.query.search === 'string' ? req.query.search : undefined
  const category =
    typeof req.query.category === 'string' ? req.query.category : undefined
  const rawStatus = typeof req.query.status === 'string' ? req.query.status : 'all'
  const status: ServiceStatus | 'all' =
    rawStatus === 'active' || rawStatus === 'inactive' ? rawStatus : 'all'

  const result = await listServices(req.user!.id, {
    search,
    category,
    status,
    page,
    limit,
  })

  res.status(200).json({
    success: true,
    message: 'Services retrieved successfully.',
    data: result,
  })
}

export async function getServiceByIdHandler(
  req: Request<{ id: string }>,
  res: Response<ApiResponse<{ service: SafeService }>>,
): Promise<void> {
  const service = await getServiceById(req.user!.id, req.params.id)

  res.status(200).json({
    success: true,
    message: 'Service retrieved successfully.',
    data: { service },
  })
}

export async function updateServiceHandler(
  req: Request<{ id: string }, unknown, UpdateServiceInput>,
  res: Response<ApiResponse<{ service: SafeService }>>,
): Promise<void> {
  const service = await updateService(req.user!.id, req.params.id, req.body)

  res.status(200).json({
    success: true,
    message: 'Service updated successfully.',
    data: { service },
  })
}

export async function updateServiceStatusHandler(
  req: Request<{ id: string }, unknown, UpdateServiceStatusInput>,
  res: Response<ApiResponse<{ service: SafeService }>>,
): Promise<void> {
  const service = await updateServiceStatus(
    req.user!.id,
    req.params.id,
    req.body.status,
  )

  res.status(200).json({
    success: true,
    message: `Service ${service.status === 'active' ? 'activated' : 'deactivated'} successfully.`,
    data: { service },
  })
}

export async function deleteServiceHandler(
  req: Request<{ id: string }>,
  res: Response<
    ApiResponse<{ action: 'deleted' | 'archived'; id: string; service?: SafeService }>
  >,
): Promise<void> {
  const result = await deleteOrArchiveService(req.user!.id, req.params.id)

  res.status(200).json({
    success: true,
    message:
      result.action === 'archived'
        ? 'Service has existing appointments and was safely archived.'
        : 'Service deleted successfully.',
    data: result,
  })
}
