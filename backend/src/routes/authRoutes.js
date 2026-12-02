import bcrypt from 'bcryptjs'
import express from 'express'
import User from '../models/User.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import {
  authCookieMaxAge,
  clearAuthCookie,
  createAuthToken,
  requireAuth,
  setAuthCookie,
} from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { loginSchema, registerSchema } from '../schemas/userSchemas.js'

const router = express.Router()

function startSession(user, response, status = 200) {
  const token = createAuthToken(user)
  setAuthCookie(response, token)
  response.status(status).json({
    data: {
      user,
      expiresIn: authCookieMaxAge / 1000,
    },
  })
}

router.post('/register', validate(registerSchema), asyncHandler(async (request, response) => {
  const user = await User.create({
    ...request.validatedBody,
    role: 'member',
  })
  startSession(user, response, 201)
}))

router.post('/login', validate(loginSchema), asyncHandler(async (request, response) => {
  const user = await User.findOne({ email: request.validatedBody.email }).select('+password')
  const passwordMatches = user && await bcrypt.compare(request.validatedBody.password, user.password)
  if (!passwordMatches) {
    const error = new Error('Email or password is incorrect.')
    error.status = 401
    throw error
  }

  startSession(user, response)
}))

router.post('/logout', (_request, response) => {
  clearAuthCookie(response)
  response.status(204).end()
})

router.get('/me', requireAuth, (request, response) => {
  response.json({ data: { user: request.user } })
})

export default router
