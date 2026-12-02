import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { asyncHandler } from './asyncHandler.js'

export const authCookieName = 'pulsework_token'
export const authCookieMaxAge = 60 * 60 * 1000

function getToken(request) {
  const cookieHeader = request.headers.cookie || ''
  const cookie = cookieHeader.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${authCookieName}=`))
  return cookie?.slice(authCookieName.length + 1)
}

export function setAuthCookie(response, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  response.setHeader(
    'Set-Cookie',
    `${authCookieName}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${authCookieMaxAge / 1000}${secure}`,
  )
}

export function clearAuthCookie(response) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  response.setHeader(
    'Set-Cookie',
    `${authCookieName}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`,
  )
}

export function createAuthToken(user) {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    const error = new Error('JWT_SECRET must be set to at least 32 characters.')
    error.status = 500
    throw error
  }
  return jwt.sign({ sub: user.id }, secret, { algorithm: 'HS256', expiresIn: '1h' })
}

export const requireAuth = asyncHandler(async (request, _response, next) => {
  const token = getToken(request)
  if (!token) {
    const error = new Error('Authentication is required.')
    error.status = 401
    throw error
  }

  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    const error = new Error('JWT_SECRET must be set to at least 32 characters.')
    error.status = 500
    throw error
  }

  let payload
  try {
    payload = jwt.verify(token, secret, { algorithms: ['HS256'] })
  } catch {
    const error = new Error('Authentication token is invalid or expired.')
    error.status = 401
    throw error
  }

  if (typeof payload === 'string' || typeof payload.sub !== 'string') {
    const error = new Error('Authentication token is invalid or expired.')
    error.status = 401
    throw error
  }

  const user = await User.findById(payload.sub)
  if (!user) {
    const error = new Error('Authentication token is invalid or expired.')
    error.status = 401
    throw error
  }

  request.user = user
  next()
})

export function requireRole(...roles) {
  return (request, _response, next) => {
    if (!request.user || !roles.includes(request.user.role)) {
      const error = new Error('You do not have permission to perform this action.')
      error.status = request.user ? 403 : 401
      next(error)
      return
    }
    next()
  }
}
