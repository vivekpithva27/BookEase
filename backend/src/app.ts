import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'
import adminRoutes from './routes/admin.routes.js'
import appointmentRoutes from './routes/appointment.routes.js'
import apiRouter from './routes/index.js'
import bookingRoutes from './routes/booking.routes.js'
import calendarRoutes from './routes/calendar.routes.js'
import healthRoutes from './routes/health.routes.js'
import invoiceRoutes from './routes/invoice.routes.js'
import notificationRoutes from './routes/notification.routes.js'
import paymentRoutes from './routes/payment.routes.js'
import serviceRoutes from './routes/service.routes.js'
import staffRoutes from './routes/staff.routes.js'

export function createApp(): express.Express {
  const app = express()

  if (env.isProduction) {
    app.set('trust proxy', 1)
  }

  app.use(helmet())
  app.use(
    cors({
      origin: env.clientOrigins,
      credentials: true,
    }),
  )
  app.use(cookieParser())
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true }))

  app.use('/api/v1', apiRouter)
  // Aliases for /api/* alongside /api/v1/*.
  app.use('/api/health', healthRoutes)
  app.use('/api/services', serviceRoutes)
  app.use('/api/staff', staffRoutes)
  app.use('/api/bookings', bookingRoutes)
  app.use('/api/appointments', appointmentRoutes)
  app.use('/api/calendar', calendarRoutes)
  app.use('/api/payments', paymentRoutes)
  app.use('/api/invoices', invoiceRoutes)
  app.use('/api/notifications', notificationRoutes)
  app.use('/api/admin', adminRoutes)

  app.use(notFound)
  app.use(errorHandler)

  return app
}
