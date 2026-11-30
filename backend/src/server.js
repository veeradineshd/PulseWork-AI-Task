import 'dotenv/config'
import mongoose from 'mongoose'
import app from './app.js'

const port = Number(process.env.PORT) || 3001
const mongoUri = process.env.MONGODB_URI

if (!mongoUri) {
  console.error('MONGODB_URI must be set before starting the API.')
  process.exitCode = 1
} else {
  try {
    await mongoose.connect(mongoUri)
    const server = app.listen(port, () => {
      console.log(`PulseWorks API listening on port ${port}`)
    })

    async function shutdown() {
      server.close(async () => {
        await mongoose.disconnect()
        process.exit(0)
      })
    }

    process.once('SIGINT', shutdown)
    process.once('SIGTERM', shutdown)
  } catch (error) {
    console.error('Unable to start PulseWorks API:', error)
    process.exitCode = 1
  }
}
