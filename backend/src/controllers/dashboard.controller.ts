import type { Request, Response } from 'express'
import { getBusinessDashboardOverview } from '../services/dashboard.service.js'
import type { ApiResponse } from '../types/api.js'
import type { BusinessDashboardOverview } from '../types/dashboard.js'

export async function getBusinessOverview(
  req: Request,
  res: Response<ApiResponse<BusinessDashboardOverview>>,
): Promise<void> {
  const overview = await getBusinessDashboardOverview(req.user!)

  res.status(200).json({
    success: true,
    message: 'Business dashboard overview retrieved.',
    data: overview,
  })
}
