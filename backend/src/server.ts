import { createApp } from './app.js'
import { connectDatabase, disconnectDatabase } from './config/database.js'
import { env } from './config/env.js'
import {
  startReminderScheduler,
  stopReminderScheduler,
} from './services/reminder.service.js'

async function startServer(): Promise<void> {
  await connectDatabase()

  const app = createApp()
  startReminderScheduler()
  const server = app.listen(env.port, () => {
    console.info(
      `[server] BookEase API listening on http://localhost:${env.port} (${env.nodeEnv})`,
    )
  })

  const shutdown = async (signal: string): Promise<void> => {
    console.info(`[server] Received ${signal}. Shutting down gracefully...`)
    stopReminderScheduler()
    server.close(async () => {
      await disconnectDatabase()
      process.exit(0)
    })
  }

  process.on('SIGINT', () => {
    void shutdown('SIGINT')
  })
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM')
  })
}

startServer().catch((error: unknown) => {
  console.error('[server] Failed to start:', error)
  process.exit(1)
})
