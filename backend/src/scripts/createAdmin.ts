import { connectDatabase, disconnectDatabase } from '../config/database.js'
import { User } from '../models/User.js'
import { USER_ROLES } from '../types/api.js'
import { hashPassword } from '../utils/crypto.js'

/**
 * Secure CLI bootstrap for Platform Administrator accounts.
 * Public registration strictly forbids creating platform_admin users.
 *
 * Required environment variables:
 *   ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD
 */
async function main(): Promise<void> {
  const fullName = process.env.ADMIN_NAME?.trim()
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const phone = process.env.ADMIN_PHONE?.trim()
  const password = process.env.ADMIN_PASSWORD

  if (!fullName || !email || !phone || !password) {
    console.error(
      'Missing required env vars: ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD',
    )
    process.exit(1)
  }

  if (password.length < 10) {
    console.error('ADMIN_PASSWORD must be at least 10 characters long.')
    process.exit(1)
  }

  const connected = await connectDatabase()
  if (!connected) {
    console.error('Unable to connect to MongoDB. Check MONGODB_URI.')
    process.exit(1)
  }

  try {
    const existing = await User.findOne({ email })
    if (existing) {
      console.error(`A user with email "${email}" already exists.`)
      process.exitCode = 1
      return
    }

    const passwordHash = await hashPassword(password)
    const admin = await User.create({
      fullName,
      email,
      phone,
      passwordHash,
      role: USER_ROLES.PLATFORM_ADMIN,
      termsAcceptedAt: new Date(),
    })

    console.info(`Platform Administrator created: ${admin.email} (${admin.id})`)
  } finally {
    await disconnectDatabase()
  }
}

main().catch((err: unknown) => {
  console.error('Failed to create admin user:', err)
  process.exit(1)
})
