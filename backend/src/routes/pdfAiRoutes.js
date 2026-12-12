import express from 'express'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

router.use(requireAuth)
router.use(async (request, response) => {
  const serviceUrl = process.env.PDF_AI_SERVICE_URL || 'http://127.0.0.1:5000'
  const internalToken = process.env.PDF_AI_INTERNAL_TOKEN

  if (process.env.NODE_ENV === 'production' && !internalToken) {
    response.status(503).json({ error: { message: 'PDF assistant service is not configured.' } })
    return
  }

  const path = request.originalUrl.slice('/api/pdf-ai'.length)
  const headers = new Headers()
  const contentType = request.get('content-type')
  if (contentType) headers.set('content-type', contentType)
  const accept = request.get('accept')
  if (accept) headers.set('accept', accept)
  if (internalToken) headers.set('x-pdf-ai-token', internalToken)

  const options = { method: request.method, headers }
  if (!['GET', 'HEAD'].includes(request.method)) {
    if (contentType?.includes('application/json')) {
      options.body = JSON.stringify(request.body || {})
    } else {
      options.body = request
      options.duplex = 'half'
    }
  }

  try {
    const upstream = await fetch(new URL(`/api${path}`, serviceUrl), options)
    response.status(upstream.status)
    const upstreamType = upstream.headers.get('content-type')
    if (upstreamType) response.set('content-type', upstreamType)
    const body = Buffer.from(await upstream.arrayBuffer())
    response.send(body)
  } catch (error) {
    console.error('PDF assistant proxy error:', error.message)
    response.status(503).json({
      error: { message: 'Unable to reach the PDF assistant service. Check that its backend is running.' },
    })
  }
})

export default router
