import type { Request, Response } from 'express'
import { getDatabaseStatus } from '../config/database.js'
import { env } from '../config/env.js'
import type { ApiResponse, HealthCheckData } from '../types/api.js'

export function getHealth(
  _req: Request,
  res: Response<ApiResponse<HealthCheckData>>,
): void {
  res.status(200).json({
    success: true,
    message: 'BookEase API is running',
    data: {
      service: 'bookease-api',
      status: 'ok',
      environment: env.nodeEnv,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      database: {
        status: getDatabaseStatus(),
      },
    },
  })
}
