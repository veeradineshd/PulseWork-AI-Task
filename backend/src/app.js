import cors from 'cors'
import express from 'express'
import mongoSanitize from 'express-mongo-sanitize'
import helmet from 'helmet'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'
import aiRoutes from './routes/aiRoutes.js'
import authRoutes from './routes/authRoutes.js'
import pdfAiRoutes from './routes/pdfAiRoutes.js'
import taskRoutes from './routes/taskRoutes.js'
import userRoutes from './routes/userRoutes.js'

const app = express()
const allowedOrigins = (process.env.CLIENT_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true)
      return
    }

    callback(new Error('Origin is not allowed by CORS'))
  },
}))
app.use(express.json({ limit: '100kb' }))
app.use(mongoSanitize())

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' })
})
app.use('/api/ai', aiRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/pdf-ai', pdfAiRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/users', userRoutes)
app.use(notFound)
app.use(errorHandler)

export default app
