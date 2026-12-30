import mongoose from 'mongoose'
import type { DatabaseStatus } from '../types/api.js'
import { env } from './env.js'

const READY_STATE_MAP: Record<number, DatabaseStatus> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

export function getDatabaseStatus(): DatabaseStatus {
  return READY_STATE_MAP[mongoose.connection.readyState] ?? 'disconnected'
}

export async function connectDatabase(): Promise<boolean> {
  if (!env.mongoUri) {
    console.warn('[database] MONGODB_URI is not set. Skipping MongoDB connection.')
    return false
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    })
    console.info(`[database] Connected to MongoDB (${mongoose.connection.name})`)
    return true
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`[database] Failed to connect to MongoDB: ${message}`)
    if (env.isProduction) {
      throw error
    }
    return false
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
    console.info('[database] Disconnected from MongoDB')
  }
}
