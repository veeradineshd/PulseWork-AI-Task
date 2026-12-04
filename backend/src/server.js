import 'dotenv/config'
import mongoose from 'mongoose'
import { createServer } from 'node:http'
import app from './app.js'
import User from './models/User.js'
import { registerSchema } from './schemas/userSchemas.js'
import { attachRealtime } from './realtime.js'

const port = Number(process.env.PORT) || 3001
const mongoUri = process.env.MONGODB_URI
const adminConfig = {
  fullName: process.env.ADMIN_NAME,
  email: process.env.ADMIN_EMAIL?.trim().toLowerCase(),
  password: process.env.ADMIN_PASSWORD,
}
const adminConfigProvided = Object.values(adminConfig).some(Boolean)
const adminConfigComplete = Object.values(adminConfig).every((value) => typeof value === 'string' && value.length > 0)
const validatedAdminConfig = adminConfigComplete ? registerSchema.safeParse(adminConfig) : null

if (!mongoUri || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('MONGODB_URI and a JWT_SECRET of at least 32 characters must be set before starting the API.')
  process.exitCode = 1
} else if (adminConfigProvided && (!adminConfigComplete || !validatedAdminConfig?.success)) {
  console.error('Set a valid ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD (8-128 characters) together.')
  process.exitCode = 1
} else {
  try {
    await mongoose.connect(mongoUri)
    if (validatedAdminConfig?.success) {
      const { email } = validatedAdminConfig.data
      const existingAdmin = await User.findOne({ email })
      if (!existingAdmin) {
        await User.create({ ...validatedAdminConfig.data, role: 'admin' })
        console.log(`Created initial Admin account for ${email}`)
      } else if (existingAdmin.role !== 'admin') {
        throw new Error('ADMIN_EMAIL is already registered as a Member; promote it through the Admin API or a trusted database operation.')
      }
    }

    if (!await User.exists({ role: 'admin' })) {
      throw new Error('No Admin account exists. Configure ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD to bootstrap one.')
    }

    const server = createServer(app)
    const realtime = attachRealtime(server, (process.env.CLIENT_ORIGINS || 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean))
    server.listen(port, () => {
      console.log(`PulseWorks API listening on port ${port}`)
    })

    async function shutdown() {
      realtime.close(async () => {
        await mongoose.disconnect()
        process.exit(0)
      })
    }

    process.once('SIGINT', shutdown)
    process.once('SIGTERM', shutdown)
  } catch (error) {
    console.error('Unable to start PulseWorks API:', error)
    await mongoose.disconnect()
    process.exitCode = 1
  }
}
