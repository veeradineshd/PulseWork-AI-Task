import { jest } from '@jest/globals'
import mongoose from 'mongoose'
import request from 'supertest'

let app

jest.unstable_mockModule('../src/realtime.js', () => ({
  publishWorkspaceActivity: jest.fn(),
}))

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-only-jwt-secret-that-is-at-least-32-characters'
  process.env.NODE_ENV = 'test'
  await mongoose.connect(
    process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/pulseworks_test',
  )

  app = (await import('../src/app.js')).default
})

afterAll(async () => {
  await mongoose.disconnect()
})

beforeEach(async () => {
  await mongoose.connection.db.dropDatabase()
})

describe('Authentication routes', () => {
  test('register, login, and return the authenticated user', async () => {
    const agent = request.agent(app)

    const registration = await agent.post('/api/auth/register').send({
      fullName: 'Test Admin',
      email: 'admin@example.com',
      password: 'Password123!',
    })

    expect(registration.status).toBe(201)
    expect(registration.headers['set-cookie'][0]).toContain('pulsework_token=')
    expect(registration.body.data.user.email).toBe('admin@example.com')
    expect(registration.body.data.user.password).toBeUndefined()

    const login = await agent.post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'Password123!',
    })
    expect(login.status).toBe(200)

    const me = await agent.get('/api/auth/me')
    expect(me.status).toBe(200)
    expect(me.body.data.user.email).toBe('admin@example.com')

    await agent.post('/api/auth/logout')
    const afterLogout = await agent.get('/api/auth/me')
    expect(afterLogout.status).toBe(401)
  })

  test('reject invalid credentials and unauthenticated access', async () => {
    await request(app).post('/api/auth/register').send({
      fullName: 'Test Member',
      email: 'member@example.com',
      password: 'Password123!',
    })

    const login = await request(app).post('/api/auth/login').send({
      email: 'member@example.com',
      password: 'WrongPassword123!',
    })
    expect(login.status).toBe(401)
    expect(login.body.error.message).toBe('Email or password is incorrect.')

    const me = await request(app).get('/api/auth/me')
    expect(me.status).toBe(401)
  })
})

describe('Task CRUD routes', () => {
  test('requires an authenticated session for PDF assistant access', async () => {
    const response = await request(app).get('/api/pdf-ai/health')
    expect(response.status).toBe(401)
  })

  async function createAuthenticatedAgent() {
    const agent = request.agent(app)
    await agent.post('/api/auth/register').send({
      fullName: 'Task User',
      email: 'task@example.com',
      password: 'Password123!',
    })
    return agent
  }

  test('proxies authenticated PDF assistant requests with the internal service token', async () => {
    const agent = await createAuthenticatedAgent()
    const originalFetch = globalThis.fetch
    const originalServiceUrl = process.env.PDF_AI_SERVICE_URL
    const originalInternalToken = process.env.PDF_AI_INTERNAL_TOKEN
    process.env.PDF_AI_SERVICE_URL = 'https://pdf-service.example'
    process.env.PDF_AI_INTERNAL_TOKEN = 'test-internal-token'
    globalThis.fetch = async (url, options) => {
      expect(options.headers.get('x-pdf-ai-token')).toBe('test-internal-token')
      if (String(url) === 'https://pdf-service.example/api/health') {
        return new Response(JSON.stringify({ status: 'ok', provider: 'openai' }), {
          headers: { 'content-type': 'application/json' },
        })
      }

      expect(String(url)).toBe('https://pdf-service.example/api/pdfs/upload')
      expect(options.duplex).toBe('half')
      const uploadChunks = []
      for await (const chunk of options.body) uploadChunks.push(chunk)
      expect(Buffer.concat(uploadChunks).toString()).toContain('sample.pdf')
      return new Response(JSON.stringify({ message: 'PDF received.' }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      })
    }

    try {
      const response = await agent.get('/api/pdf-ai/health')
      expect(response.status).toBe(200)
      expect(response.body.provider).toBe('openai')

      const upload = await agent
        .post('/api/pdf-ai/pdfs/upload')
        .attach('pdf', Buffer.from('%PDF-1.4'), {
          filename: 'sample.pdf',
          contentType: 'application/pdf',
        })
      expect(upload.status).toBe(201)
      expect(upload.body.message).toBe('PDF received.')
    } finally {
      globalThis.fetch = originalFetch
      if (originalServiceUrl === undefined) delete process.env.PDF_AI_SERVICE_URL
      else process.env.PDF_AI_SERVICE_URL = originalServiceUrl
      if (originalInternalToken === undefined) delete process.env.PDF_AI_INTERNAL_TOKEN
      else process.env.PDF_AI_INTERNAL_TOKEN = originalInternalToken
    }
  })

  const taskPayload = {
    title: 'Automated test task',
    description: 'A task created by the Jest API test suite.',
    project: 'Internal Tools',
    priority: 'High',
    status: 'To do',
    dueDate: '2026-12-31',
    assignee: null,
  }

  test('create, list, get, update, and delete a task', async () => {
    const agent = await createAuthenticatedAgent()

    const created = await agent.post('/api/tasks').send(taskPayload)
    expect(created.status).toBe(201)
    expect(created.body.data.title).toBe(taskPayload.title)

    const taskId = created.body.data._id

    const list = await agent.get('/api/tasks')
    expect(list.status).toBe(200)
    expect(list.body.data).toHaveLength(1)

    const getTask = await agent.get(`/api/tasks/${taskId}`)
    expect(getTask.status).toBe(200)
    expect(getTask.body.data._id).toBe(taskId)

    const updated = await agent.patch(`/api/tasks/${taskId}`).send({
      title: 'Updated test task',
      status: 'Completed',
    })
    expect(updated.status).toBe(200)
    expect(updated.body.data.title).toBe('Updated test task')
    expect(updated.body.data.status).toBe('Completed')

    const deleted = await agent.delete(`/api/tasks/${taskId}`)
    expect(deleted.status).toBe(204)

    const missing = await agent.get(`/api/tasks/${taskId}`)
    expect(missing.status).toBe(404)
  })

  test('requires authentication and validates task input', async () => {
    const unauthenticated = await request(app).get('/api/tasks')
    expect(unauthenticated.status).toBe(401)

    const agent = await createAuthenticatedAgent()
    const invalid = await agent.post('/api/tasks').send({
      title: 'x',
      description: 'short',
    })

    expect(invalid.status).toBe(400)
    expect(invalid.body.error.message).toBe('Request validation failed.')

    const invalidId = await agent.get('/api/tasks/not-an-object-id')
    expect(invalidId.status).toBe(400)
  })
})
