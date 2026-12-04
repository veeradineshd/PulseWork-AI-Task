import jwt from 'jsonwebtoken'
import { Server } from 'socket.io'
import User from './models/User.js'
import WorkspaceActivity from './models/WorkspaceActivity.js'
import WorkspaceMessage from './models/WorkspaceMessage.js'
import { authCookieName } from './middleware/auth.js'

const workspaceRoom = 'workspace'
let io

function getCookieToken(cookieHeader = '') {
  const cookie = cookieHeader.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${authCookieName}=`))
  return cookie?.slice(authCookieName.length + 1)
}

export function attachRealtime(server, allowedOrigins) {
  io = new Server(server, {
    cors: {
      credentials: true,
      origin: allowedOrigins,
    },
  })

  io.use(async (socket, next) => {
    const origin = socket.request.headers.origin
    if (origin && !allowedOrigins.includes(origin)) {
      next(new Error('Origin is not allowed.'))
      return
    }

    const token = getCookieToken(socket.request.headers.cookie)
    const secret = process.env.JWT_SECRET
    if (!token || !secret || secret.length < 32) {
      next(new Error('Authentication is required.'))
      return
    }

    let payload
    try {
      payload = jwt.verify(token, secret, { algorithms: ['HS256'] })
    } catch {
      next(new Error('Authentication token is invalid or expired.'))
      return
    }

    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      next(new Error('Authentication token is invalid or expired.'))
      return
    }

    try {
      const user = await User.findById(payload.sub)
      if (!user) {
        next(new Error('Authentication token is invalid or expired.'))
        return
      }
      socket.data.user = { id: user.id, fullName: user.fullName }
      socket.data.tokenExpiresAt = payload.exp * 1000
      next()
    } catch (error) {
      next(error)
    }
  })

  io.on('connection', (socket) => {
    socket.join(workspaceRoom)
    const expiryDelay = socket.data.tokenExpiresAt - Date.now()
    const expiryTimer = setTimeout(() => socket.disconnect(true), Math.max(expiryDelay, 0))
    expiryTimer.unref?.()

    socket.on('disconnect', () => clearTimeout(expiryTimer))
    socket.on('workspace:history', async (acknowledge) => {
      if (typeof acknowledge !== 'function') return
      try {
        const [activity, messages] = await Promise.all([
          WorkspaceActivity.find().sort({ createdAt: -1 }).limit(50).lean(),
          WorkspaceMessage.find().sort({ createdAt: -1 }).limit(50).lean(),
        ])
        acknowledge({
          data: {
            activity: activity.reverse(),
            messages: messages.reverse(),
          },
        })
      } catch {
        acknowledge({ error: 'Unable to load workspace history.' })
      }
    })

    let messageWindowStartedAt = 0
    let messagesInWindow = 0
    socket.on('workspace:message', async (payload, acknowledge) => {
      const respond = typeof acknowledge === 'function' ? acknowledge : () => {}
      const text = typeof payload?.text === 'string' ? payload.text.trim() : ''
      if (!text || text.length > 1000) {
        respond({ error: 'Messages must contain 1 to 1000 characters.' })
        return
      }

      const now = Date.now()
      if (now - messageWindowStartedAt >= 10_000) {
        messageWindowStartedAt = now
        messagesInWindow = 0
      }
      messagesInWindow += 1
      if (messagesInWindow > 10) {
        respond({ error: 'Please wait before sending more messages.' })
        return
      }

      try {
        const message = await WorkspaceMessage.create({
          author: socket.data.user.id,
          authorName: socket.data.user.fullName,
          text,
        })
        const serializedMessage = message.toJSON()
        io.to(workspaceRoom).emit('workspace:message', serializedMessage)
        respond({ data: serializedMessage })
      } catch {
        respond({ error: 'Unable to send your message. Please try again.' })
      }
    })
  })

  return io
}

export function publishWorkspaceActivity(activity) {
  if (!io) throw new Error('Realtime server is not initialized.')
  io.to(workspaceRoom).emit('workspace:activity', activity.toJSON())
}
