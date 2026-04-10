import cors from 'cors'
import express from 'express'
import { randomUUID } from 'node:crypto'

const PORT = Number(process.env.PORT || 4000)

/** @typedef {{ id: string, name: string, email: string, password: string }} UserRow */
/** @typedef {{ id: string, name: string, description: string | null, owner_id: string, created_at: string }} ProjectRow */
/** @typedef {{ id: string, title: string, description: string | null, status: string, priority: string, project_id: string, assignee_id: string | null, due_date: string | null, created_at: string, updated_at: string, created_by: string }} TaskRow */

const users = new Map()
const projects = new Map()
const tasks = new Map()
/** @type {Map<string, string>} token -> userId */
const sessions = new Map()

function nowIso() {
  return new Date().toISOString()
}

function todayDate() {
  return new Date().toISOString().slice(0, 10)
}

function validationError(fields) {
  return { error: 'validation failed', fields }
}

function requireAuth(req, res, next) {
  const h = req.headers.authorization
  if (!h || !h.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'unauthorized' })
  }
  const token = h.slice(7)
  const userId = sessions.get(token)
  if (!userId || !users.has(userId)) {
    return res.status(401).json({ error: 'unauthorized' })
  }
  req.userId = userId
  req.token = token
  next()
}

function userCanAccessProject(userId, projectId) {
  const p = projects.get(projectId)
  if (!p) return false
  if (p.owner_id === userId) return true
  for (const t of tasks.values()) {
    if (t.project_id === projectId && t.assignee_id === userId) return true
  }
  return false
}

function userPublic(u) {
  return { id: u.id, name: u.name, email: u.email }
}

function taskPublic(t) {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    project_id: t.project_id,
    assignee_id: t.assignee_id,
    due_date: t.due_date,
    created_at: t.created_at,
    updated_at: t.updated_at,
  }
}

// Seed
const seedUserId = randomUUID()
const seedProjectId = randomUUID()
users.set(seedUserId, {
  id: seedUserId,
  name: 'Test User',
  email: 'test@example.com',
  password: 'password123',
})
projects.set(seedProjectId, {
  id: seedProjectId,
  name: 'Sample project',
  description: 'Seeded for reviewers',
  owner_id: seedUserId,
  created_at: nowIso(),
})

const statuses = ['todo', 'in_progress', 'done']
for (let i = 0; i < 3; i++) {
  const tid = randomUUID()
  tasks.set(tid, {
    id: tid,
    title: `Sample task ${i + 1}`,
    description: i === 0 ? 'First task' : null,
    status: statuses[i],
    priority: i === 2 ? 'high' : 'medium',
    project_id: seedProjectId,
    assignee_id: i === 1 ? seedUserId : null,
    due_date: i === 0 ? todayDate() : null,
    created_at: nowIso(),
    updated_at: nowIso(),
    created_by: seedUserId,
  })
}

const app = express()
app.use(cors())
app.use(express.json())

app.post('/auth/register', (req, res) => {
  const { name, email, password } = req.body || {}
  const fields = {}
  if (!name || !String(name).trim()) fields.name = 'is required'
  if (!email || !String(email).trim()) fields.email = 'is required'
  if (!password) fields.password = 'is required'
  if (Object.keys(fields).length) {
    return res.status(400).json(validationError(fields))
  }
  const em = String(email).trim().toLowerCase()
  for (const u of users.values()) {
    if (u.email.toLowerCase() === em) {
      return res.status(400).json(validationError({ email: 'already in use' }))
    }
  }
  const id = randomUUID()
  users.set(id, {
    id,
    name: String(name).trim(),
    email: em,
    password: String(password),
  })
  const token = `mock.${randomUUID()}`
  sessions.set(token, id)
  const u = users.get(id)
  return res.status(201).json({ token, user: userPublic(u) })
})

app.post('/auth/login', (req, res) => {
  const { email, password } = req.body || {}
  const fields = {}
  if (!email || !String(email).trim()) fields.email = 'is required'
  if (!password) fields.password = 'is required'
  if (Object.keys(fields).length) {
    return res.status(400).json(validationError(fields))
  }
  const em = String(email).trim().toLowerCase()
  let found = null
  for (const u of users.values()) {
    if (u.email.toLowerCase() === em) {
      found = u
      break
    }
  }
  if (!found || found.password !== String(password)) {
    return res.status(401).json({ error: 'unauthorized' })
  }
  const token = `mock.${randomUUID()}`
  sessions.set(token, found.id)
  return res.json({ token, user: userPublic(found) })
})

app.get('/projects', requireAuth, (req, res) => {
  const uid = req.userId
  const list = []
  for (const p of projects.values()) {
    if (p.owner_id === uid) {
      list.push(p)
      continue
    }
    let hasTask = false
    for (const t of tasks.values()) {
      if (t.project_id === p.id && t.assignee_id === uid) {
        hasTask = true
        break
      }
    }
    if (hasTask) list.push(p)
  }
  list.sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
  return res.json({
    projects: list.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      owner_id: p.owner_id,
      created_at: p.created_at,
    })),
  })
})

app.post('/projects', requireAuth, (req, res) => {
  const { name, description } = req.body || {}
  const fields = {}
  if (!name || !String(name).trim()) fields.name = 'is required'
  if (Object.keys(fields).length) {
    return res.status(400).json(validationError(fields))
  }
  const id = randomUUID()
  const row = {
    id,
    name: String(name).trim(),
    description:
      description == null || description === ''
        ? null
        : String(description),
    owner_id: req.userId,
    created_at: nowIso(),
  }
  projects.set(id, row)
  return res.status(201).json({
    id: row.id,
    name: row.name,
    description: row.description,
    owner_id: row.owner_id,
    created_at: row.created_at,
  })
})

app.get('/projects/:id', requireAuth, (req, res) => {
  const p = projects.get(req.params.id)
  if (!p) return res.status(404).json({ error: 'not found' })
  if (!userCanAccessProject(req.userId, p.id)) {
    return res.status(403).json({ error: 'forbidden' })
  }
  const projectTasks = []
  for (const t of tasks.values()) {
    if (t.project_id === p.id) projectTasks.push(taskPublic(t))
  }
  return res.json({
    id: p.id,
    name: p.name,
    description: p.description,
    owner_id: p.owner_id,
    created_at: p.created_at,
    tasks: projectTasks,
  })
})

app.patch('/projects/:id', requireAuth, (req, res) => {
  const p = projects.get(req.params.id)
  if (!p) return res.status(404).json({ error: 'not found' })
  if (p.owner_id !== req.userId) {
    return res.status(403).json({ error: 'forbidden' })
  }
  const { name, description } = req.body || {}
  if (name !== undefined) p.name = String(name).trim()
  if (description !== undefined) {
    p.description =
      description === null || description === '' ? null : String(description)
  }
  return res.json({
    id: p.id,
    name: p.name,
    description: p.description,
    owner_id: p.owner_id,
    created_at: p.created_at,
  })
})

app.delete('/projects/:id', requireAuth, (req, res) => {
  const p = projects.get(req.params.id)
  if (!p) return res.status(404).json({ error: 'not found' })
  if (p.owner_id !== req.userId) {
    return res.status(403).json({ error: 'forbidden' })
  }
  for (const [tid, t] of tasks) {
    if (t.project_id === p.id) tasks.delete(tid)
  }
  projects.delete(p.id)
  return res.status(204).end()
})

app.get('/projects/:id/tasks', requireAuth, (req, res) => {
  const p = projects.get(req.params.id)
  if (!p) return res.status(404).json({ error: 'not found' })
  if (!userCanAccessProject(req.userId, p.id)) {
    return res.status(403).json({ error: 'forbidden' })
  }
  const { status, assignee } = req.query
  const out = []
  for (const t of tasks.values()) {
    if (t.project_id !== p.id) continue
    if (status && t.status !== status) continue
    if (assignee && t.assignee_id !== assignee) continue
    out.push(taskPublic(t))
  }
  return res.json({ tasks: out })
})

app.post('/projects/:id/tasks', requireAuth, (req, res) => {
  const p = projects.get(req.params.id)
  if (!p) return res.status(404).json({ error: 'not found' })
  if (!userCanAccessProject(req.userId, p.id)) {
    return res.status(403).json({ error: 'forbidden' })
  }
  const { title, description, priority, assignee_id, due_date } = req.body || {}
  const fields = {}
  if (!title || !String(title).trim()) fields.title = 'is required'
  if (Object.keys(fields).length) {
    return res.status(400).json(validationError(fields))
  }
  const id = randomUUID()
  const row = {
    id,
    title: String(title).trim(),
    description:
      description == null || description === ''
        ? null
        : String(description),
    status: 'todo',
    priority: ['low', 'medium', 'high'].includes(priority)
      ? priority
      : 'medium',
    project_id: p.id,
    assignee_id: assignee_id || null,
    due_date: due_date || null,
    created_at: nowIso(),
    updated_at: nowIso(),
    created_by: req.userId,
  }
  tasks.set(id, row)
  return res.status(201).json(taskPublic(row))
})

app.patch('/tasks/:id', requireAuth, (req, res) => {
  const t = tasks.get(req.params.id)
  if (!t) return res.status(404).json({ error: 'not found' })
  const p = projects.get(t.project_id)
  if (!p || !userCanAccessProject(req.userId, p.id)) {
    return res.status(403).json({ error: 'forbidden' })
  }
  const body = req.body || {}
  if (body.title !== undefined) t.title = String(body.title).trim()
  if (body.description !== undefined) {
    t.description =
      body.description === null || body.description === ''
        ? null
        : String(body.description)
  }
  if (body.status !== undefined) {
    if (['todo', 'in_progress', 'done'].includes(body.status)) {
      t.status = body.status
    }
  }
  if (body.priority !== undefined) {
    if (['low', 'medium', 'high'].includes(body.priority)) {
      t.priority = body.priority
    }
  }
  if (body.assignee_id !== undefined) {
    t.assignee_id = body.assignee_id || null
  }
  if (body.due_date !== undefined) {
    t.due_date = body.due_date || null
  }
  t.updated_at = nowIso()
  return res.json(taskPublic(t))
})

app.delete('/tasks/:id', requireAuth, (req, res) => {
  const t = tasks.get(req.params.id)
  if (!t) return res.status(404).json({ error: 'not found' })
  const p = projects.get(t.project_id)
  if (!p) return res.status(404).json({ error: 'not found' })
  const owner = p.owner_id === req.userId
  const creator = t.created_by === req.userId
  if (!owner && !creator) {
    return res.status(403).json({ error: 'forbidden' })
  }
  tasks.delete(t.id)
  return res.status(204).end()
})

app.listen(PORT, () => {
  console.log(`TaskFlow mock API listening on http://localhost:${PORT}`)
})
