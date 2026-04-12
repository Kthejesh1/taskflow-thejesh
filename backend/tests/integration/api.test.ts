import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import type { Application } from 'express'

const hasDb = Boolean(process.env.DATABASE_URL)

describe.skipIf(!hasDb)('HTTP API (integration)', () => {
  let app: Application
  let token: string
  const seedProjectId = 'b0000000-0000-4000-8000-000000000001'
  const seedTaskTodo = 'c0000000-0000-4000-8000-000000000001'

  beforeAll(async () => {
    const { createApp } = await import('../../src/app.js')
    const pino = (await import('pino')).default
    app = createApp(pino({ level: 'silent' }))
    const { runMigrationsUp } = await import('../../src/db/runMigrations.js')
    await runMigrationsUp()
    const login = await request(app).post('/auth/login').send({
      email: 'test@example.com',
      password: 'password123',
    })
    expect(login.status).toBe(200)
    expect(login.body.success).toBe(true)
    token = login.body.data.token as string
  })

  afterAll(async () => {
    const { closePool } = await import('../../src/db/pool.js')
    await closePool()
  })

  it('POST /auth/login rejects wrong password', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'test@example.com',
      password: 'wrong',
    })
    expect(res.status).toBe(401)
    expect(res.body).toEqual({ error: 'unauthorized' })
  })

  it('POST /auth/login validation returns flat error + fields', async () => {
    const res = await request(app).post('/auth/login').send({})
    expect(res.status).toBe(400)
    expect(res.body).toEqual({
      error: 'validation failed',
      fields: {
        email: 'Email is required',
        password: 'Password is required',
      },
    })
  })

  it('GET /projects without token returns 401', async () => {
    const res = await request(app).get('/projects')
    expect(res.status).toBe(401)
    expect(res.body).toEqual({ error: 'unauthorized' })
  })

  it('GET /projects/:id includes tasks array', async () => {
    const res = await request(app)
      .get(`/projects/${seedProjectId}`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(Array.isArray(res.body.data.tasks)).toBe(true)
    expect(res.body.data.tasks.length).toBeGreaterThanOrEqual(3)
  })

  it('GET /users returns users including seed user', async () => {
    const res = await request(app)
      .get('/users')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(Array.isArray(res.body.data.users)).toBe(true)
    const emails = res.body.data.users.map((u: { email: string }) => u.email)
    expect(emails).toContain('test@example.com')
  })

  it('GET /projects returns seeded project for test user', async () => {
    const res = await request(app)
      .get('/projects')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(Array.isArray(res.body.data.projects)).toBe(true)
    expect(typeof res.body.data.total).toBe('number')
    expect(res.body.data.page).toBe(1)
    expect(typeof res.body.data.limit).toBe('number')
    const ids = res.body.data.projects.map((p: { id: string }) => p.id)
    expect(ids).toContain(seedProjectId)
  })

  it('GET /projects/:id/tasks filters by status', async () => {
    const res = await request(app)
      .get(`/projects/${seedProjectId}/tasks`)
      .query({ status: 'todo' })
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(typeof res.body.data.total).toBe('number')
    expect(res.body.data.status_counts).toMatchObject({
      todo: expect.any(Number),
      in_progress: expect.any(Number),
      done: expect.any(Number),
    })
    const ids = res.body.data.tasks.map((t: { id: string }) => t.id)
    expect(ids).toContain(seedTaskTodo)
    expect(res.body.data.tasks.every((t: { status: string }) => t.status === 'todo')).toBe(
      true,
    )
  })

  it('PATCH /tasks/:id updates status', async () => {
    const { pool } = await import('../../src/db/pool.js')
    const res = await request(app)
      .patch(`/tasks/${seedTaskTodo}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'in_progress' })
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.status).toBe('in_progress')
    await pool.query(
      `UPDATE tasks SET status = 'todo', updated_at = now() WHERE id = $1`,
      [seedTaskTodo],
    )
  })

  it('PATCH /tasks/:id updates sort_rank', async () => {
    const { pool } = await import('../../src/db/pool.js')
    const res = await request(app)
      .patch(`/tasks/${seedTaskTodo}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ sort_rank: 12.5 })
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.sort_rank).toBe(12.5)
    await pool.query(
      `UPDATE tasks SET sort_rank = 1000, updated_at = now() WHERE id = $1`,
      [seedTaskTodo],
    )
  })
})
