import mongoose from 'mongoose'
import { Service } from '../models/Service.js'
import type {
  SafeService,
  ServiceListQuery,
  ServiceListResult,
  ServiceStatus,
} from '../types/service.js'
import { AppError } from '../utils/AppError.js'
import type {
  CreateServiceInput,
  UpdateServiceInput,
} from '../validators/service.validator.js'

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function assertValidServiceId(id: string): void {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid service identifier.', 400)
  }
}

async function hasExistingAppointments(serviceId: mongoose.Types.ObjectId): Promise<boolean> {
  const db = mongoose.connection.db
  if (!db) return false

  const collections = await db
    .listCollections({ name: 'appointments' })
    .toArray()
  if (collections.length === 0) return false

  const count = await db
    .collection('appointments')
    .countDocuments({ serviceId }, { limit: 1 })
  return count > 0
}

export async function createService(
  ownerId: string,
  input: CreateServiceInput,
): Promise<SafeService> {
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)

  const service = await Service.create({
    ...input,
    businessOwnerId: ownerObjectId,
    workspaceId: ownerObjectId,
  })

  return service.toSafeService()
}

export async function listServices(
  ownerId: string,
  query: ServiceListQuery,
): Promise<ServiceListResult> {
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

  if (query.category && query.category !== 'all') {
    filter.category = query.category
  }

  if (query.search && query.search.trim().length > 0) {
    const pattern = new RegExp(escapeRegExp(query.search.trim()), 'i')
    filter.$or = [{ name: pattern }, { category: pattern }, { description: pattern }]
  }

  const page = Math.max(1, query.page)
  const limit = Math.min(50, Math.max(1, query.limit))
  const skip = (page - 1) * limit

  const [services, totalItems, totalCount, activeCount, inactiveCount, categories] =
    await Promise.all([
      Service.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Service.countDocuments(filter),
      Service.countDocuments(baseScope),
      Service.countDocuments({ ...baseScope, status: 'active' }),
      Service.countDocuments({ ...baseScope, status: 'inactive' }),
      Service.distinct('category', baseScope),
    ])

  const totalPages = Math.max(1, Math.ceil(totalItems / limit))

  return {
    services: services.map((item) => item.toSafeService()),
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
    categories: (categories as string[]).filter(Boolean).sort((a, b) => a.localeCompare(b)),
  }
}

export async function getServiceById(
  ownerId: string,
  serviceId: string,
): Promise<SafeService> {
  assertValidServiceId(serviceId)
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)

  const service = await Service.findOne({
    _id: serviceId,
    businessOwnerId: ownerObjectId,
    workspaceId: ownerObjectId,
    isArchived: false,
  })

  if (!service) {
    throw new AppError('Service not found.', 404)
  }

  return service.toSafeService()
}

export async function updateService(
  ownerId: string,
  serviceId: string,
  input: UpdateServiceInput,
): Promise<SafeService> {
  assertValidServiceId(serviceId)
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)

  const service = await Service.findOneAndUpdate(
    {
      _id: serviceId,
      businessOwnerId: ownerObjectId,
      workspaceId: ownerObjectId,
      isArchived: false,
    },
    { $set: input },
    { returnDocument: 'after', runValidators: true },
  )

  if (!service) {
    throw new AppError('Service not found.', 404)
  }

  return service.toSafeService()
}

export async function updateServiceStatus(
  ownerId: string,
  serviceId: string,
  status: ServiceStatus,
): Promise<SafeService> {
  assertValidServiceId(serviceId)
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)

  const service = await Service.findOneAndUpdate(
    {
      _id: serviceId,
      businessOwnerId: ownerObjectId,
      workspaceId: ownerObjectId,
      isArchived: false,
    },
    { $set: { status } },
    { returnDocument: 'after', runValidators: true },
  )

  if (!service) {
    throw new AppError('Service not found.', 404)
  }

  return service.toSafeService()
}

export async function deleteOrArchiveService(
  ownerId: string,
  serviceId: string,
): Promise<{ action: 'deleted' | 'archived'; service?: SafeService; id: string }> {
  assertValidServiceId(serviceId)
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId)

  const service = await Service.findOne({
    _id: serviceId,
    businessOwnerId: ownerObjectId,
    workspaceId: ownerObjectId,
    isArchived: false,
  })

  if (!service) {
    throw new AppError('Service not found.', 404)
  }

  const hasAppointments = await hasExistingAppointments(service._id)
  if (hasAppointments) {
    service.status = 'inactive'
    service.isArchived = true
    service.archivedAt = new Date()
    await service.save()

    return {
      action: 'archived',
      id: String(service._id),
      service: service.toSafeService(),
    }
  }

  await service.deleteOne()
  return {
    action: 'deleted',
    id: String(service._id),
  }
}
