/**
 * In-memory mock API: same response shapes as the real backend (envelopes, pagination, field errors).
 * Used when the client talks to the mock layer instead of `REACT_APP_API_URL`.
 */
import type {
  AuthResponse,
  Project,
  Task,
  TaskPriority,
  TaskStatus,
  User,
  UserPublic,
} from './types'
import * as store from './store'
import {
  getProjectDescriptionValidationError,
  getProjectNameValidationError,
  PROJECT_NAME_DUPLICATE_MSG,
} from '../lib/validation'

const NETWORK_DELAY_MS = 200

function delay(ms: number = NETWORK_DELAY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
}

function newToken(): string {
  return `mock-${newId()}`
}

export class MockApiError extends Error {
  status: number
  fields?: Record<string, string>

  constructor(
    message: string,
    status: number,
    fields?: Record<string, string>,
  ) {
    super(message)
    this.name = 'MockApiError'
    this.status = status
    this.fields = fields
  }
}

function requireAuth(token: string | null | undefined): string {
  if (!token) throw new MockApiError('unauthorized', 401)
  const uid = store.getUserIdForToken(token)
  if (!uid) throw new MockApiError('unauthorized', 401)
  return uid
}

function projectWithOwnerName(p: Project): Project {
  const u = store.listUsers().find((x) => x.id === p.owner_id)
  return { ...p, owner_name: u?.name ?? 'Unknown' }
}

function nextSortRankForProjectStatus(projectId: string, status: TaskStatus): number {
  const same = store
    .listTasks()
    .filter((t) => t.project_id === projectId && t.status === status)
  let max = 0
  for (const t of same) {
    if (t.sort_rank > max) max = t.sort_rank
  }
  return max + 1000
}

function userCanAccessProject(userId: string, projectId: string): boolean {
  const p = store.getProject(projectId)
  if (!p) return false
  if (p.owner_id === userId) return true
  return store
    .listTasks()
    .some((t) => t.project_id === projectId && t.assignee_id === userId)
}

function toPublic(u: User): UserPublic {
  return store.userPublic(u)
}

export async function login(
  email: string,
  password: string,
): Promise<AuthResponse> {
  await delay()
  const u = store.findUserByEmail(email)
  if (!u || u.password !== password) {
    throw new MockApiError('unauthorized', 401)
  }
  const token = newToken()
  store.setSession(token, u.id)
  return { token, user: toPublic(u) }
}

export async function register(
  name: string,
  email: string,
  password: string,
): Promise<AuthResponse> {
  await delay()
  const fields: Record<string, string> = {}
  if (!name.trim()) fields.name = 'Name is required'
  if (!email.trim()) fields.email = 'Email is required'
  if (!password) fields.password = 'Password is required'
  if (Object.keys(fields).length) {
    throw new MockApiError('validation failed', 400, fields)
  }
  if (store.findUserByEmail(email)) {
    throw new MockApiError('validation failed', 400, {
      email: 'already registered',
    })
  }
  const user: User = {
    id: newId(),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    created_at: new Date().toISOString(),
  }
  store.addUser(user)
  const token = newToken()
  store.setSession(token, user.id)
  return { token, user: toPublic(user) }
}

export type PaginatedProjects = {
  projects: Project[]
  total: number
  page: number
  limit: number
}

export async function listProjects(
  token: string,
  opts?: { page?: number; limit?: number },
): Promise<PaginatedProjects> {
  await delay()
  const uid = requireAuth(token)
  const all = store.listProjects()
  const visible = all.filter((p) => {
    if (p.owner_id === uid) return true
    return store
      .listTasks()
      .some((t) => t.project_id === p.id && t.assignee_id === uid)
  })
  visible.sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
  const withOwners = visible.map(projectWithOwnerName)
  const limit = Math.min(50, Math.max(1, opts?.limit ?? 10))
  const requestedPage = Math.max(1, opts?.page ?? 1)
  const total = withOwners.length
  const totalPages = total <= 0 ? 1 : Math.ceil(total / limit)
  const page = Math.min(requestedPage, Math.max(1, totalPages))
  const offset = (page - 1) * limit
  return {
    projects: withOwners.slice(offset, offset + limit),
    total,
    page,
    limit,
  }
}

function projectNameDuplicateForOwner(
  ownerId: string,
  nameTrimmed: string,
  excludeProjectId?: string,
): boolean {
  const lower = nameTrimmed.toLowerCase()
  return store.listProjects().some(
    (p) =>
      p.owner_id === ownerId &&
      p.id !== excludeProjectId &&
      p.name.toLowerCase() === lower,
  )
}

export async function createProject(
  token: string,
  body: { name: string; description?: string },
): Promise<Project> {
  await delay()
  const uid = requireAuth(token)
  const fields: Record<string, string> = {}
  const nameTrimmed = (body.name ?? '').trim()
  const nameErr = getProjectNameValidationError(nameTrimmed)
  if (nameErr) fields.name = nameErr
  else if (projectNameDuplicateForOwner(uid, nameTrimmed)) {
    fields.name = PROJECT_NAME_DUPLICATE_MSG
  }
  const descErr = getProjectDescriptionValidationError(body.description ?? '')
  if (descErr) fields.description = descErr
  if (Object.keys(fields).length) {
    throw new MockApiError('validation failed', 400, fields)
  }
  const p: Project = {
    id: newId(),
    name: nameTrimmed,
    description:
      body.description == null || body.description === ''
        ? null
        : String(body.description).trim() || null,
    owner_id: uid,
    created_at: new Date().toISOString(),
  }
  store.addProject(p)
  return projectWithOwnerName(p)
}

export async function getProject(token: string, projectId: string): Promise<Project> {
  await delay()
  const uid = requireAuth(token)
  const p = store.getProject(projectId)
  if (!p) throw new MockApiError('not found', 404)
  if (!userCanAccessProject(uid, projectId)) {
    throw new MockApiError('forbidden', 403)
  }
  return projectWithOwnerName(p)
}

export async function updateProject(
  token: string,
  projectId: string,
  body: { name?: string; description?: string | null },
): Promise<Project> {
  await delay()
  const uid = requireAuth(token)
  const p = store.getProject(projectId)
  if (!p) throw new MockApiError('not found', 404)
  if (p.owner_id !== uid) throw new MockApiError('forbidden', 403)

  const fields: Record<string, string> = {}
  let nameTrimmed: string | undefined
  if (body.name !== undefined) {
    nameTrimmed = body.name.trim()
    const nameErr = getProjectNameValidationError(nameTrimmed)
    if (nameErr) fields.name = nameErr
    else if (projectNameDuplicateForOwner(uid, nameTrimmed, projectId)) {
      fields.name = PROJECT_NAME_DUPLICATE_MSG
    }
  }
  if (body.description !== undefined && body.description !== null) {
    const descErr = getProjectDescriptionValidationError(String(body.description))
    if (descErr) fields.description = descErr
  }
  if (Object.keys(fields).length) {
    throw new MockApiError('validation failed', 400, fields)
  }

  const next = store.updateProject(projectId, {
    ...(nameTrimmed !== undefined ? { name: nameTrimmed } : {}),
    ...(body.description !== undefined
      ? {
          description:
            body.description === '' || body.description == null
              ? null
              : String(body.description).trim() || null,
        }
      : {}),
  })
  if (!next) throw new MockApiError('not found', 404)
  return projectWithOwnerName(next)
}

export async function deleteProject(token: string, projectId: string): Promise<void> {
  await delay()
  const uid = requireAuth(token)
  const p = store.getProject(projectId)
  if (!p) throw new MockApiError('not found', 404)
  if (p.owner_id !== uid) throw new MockApiError('forbidden', 403)
  store.deleteProject(projectId)
}

export type TaskListResponse = {
  tasks: Task[]
  total: number
  page: number
  limit: number
  status_counts: Record<TaskStatus, number>
}

export async function listTasks(
  token: string,
  projectId: string,
  query?: { status?: TaskStatus; assignee?: string; page?: number; limit?: number },
): Promise<TaskListResponse> {
  await delay()
  const uid = requireAuth(token)
  const p = store.getProject(projectId)
  if (!p) throw new MockApiError('not found', 404)
  if (!userCanAccessProject(uid, projectId)) {
    throw new MockApiError('forbidden', 403)
  }
  let list = store.listTasks().filter((t) => t.project_id === projectId)
  if (query?.status) list = list.filter((t) => t.status === query.status)
  if (query?.assignee) list = list.filter((t) => t.assignee_id === query.assignee)
  const statusOrder: TaskStatus[] = ['todo', 'in_progress', 'done']
  list.sort((a, b) => {
    const ia = statusOrder.indexOf(a.status)
    const ib = statusOrder.indexOf(b.status)
    if (ia !== ib) return ia - ib
    if (a.sort_rank !== b.sort_rank) return a.sort_rank - b.sort_rank
    if (a.created_at < b.created_at) return -1
    if (a.created_at > b.created_at) return 1
    return a.id < b.id ? -1 : 1
  })

  let countBase = store.listTasks().filter((t) => t.project_id === projectId)
  if (query?.assignee) {
    countBase = countBase.filter((t) => t.assignee_id === query.assignee)
  }
  const status_counts: Record<TaskStatus, number> = {
    todo: 0,
    in_progress: 0,
    done: 0,
  }
  for (const t of countBase) {
    status_counts[t.status] += 1
  }

  const limit = Math.min(50, Math.max(1, query?.limit ?? 10))
  const requestedPage = Math.max(1, query?.page ?? 1)
  const total = list.length
  const totalPages = total <= 0 ? 1 : Math.ceil(total / limit)
  const page = Math.min(requestedPage, Math.max(1, totalPages))
  const offset = (page - 1) * limit

  return {
    tasks: list.slice(offset, offset + limit),
    total,
    page,
    limit,
    status_counts,
  }
}

export async function createTask(
  token: string,
  projectId: string,
  body: {
    title: string
    description?: string
    status?: TaskStatus
    priority?: TaskPriority
    assignee_id?: string | null
    due_date?: string | null
  },
): Promise<Task> {
  await delay()
  const uid = requireAuth(token)
  const p = store.getProject(projectId)
  if (!p) throw new MockApiError('not found', 404)
  if (!userCanAccessProject(uid, projectId)) {
    throw new MockApiError('forbidden', 403)
  }
  const fields: Record<string, string> = {}
  if (!body.title?.trim()) fields.title = 'Title is required'
  if (Object.keys(fields).length) {
    throw new MockApiError('validation failed', 400, fields)
  }
  const now = new Date().toISOString()
  const initialStatus: TaskStatus =
    body.status && ['todo', 'in_progress', 'done'].includes(body.status)
      ? body.status
      : 'todo'
  const task: Task = {
    id: newId(),
    title: body.title.trim(),
    description:
      body.description == null || body.description === ''
        ? null
        : String(body.description),
    status: initialStatus,
    priority: ['low', 'medium', 'high'].includes(body.priority ?? '')
      ? (body.priority as TaskPriority)
      : 'medium',
    project_id: projectId,
    assignee_id: body.assignee_id ?? null,
    due_date: body.due_date ?? null,
    created_at: now,
    updated_at: now,
    created_by: uid,
    sort_rank: nextSortRankForProjectStatus(projectId, initialStatus),
  }
  store.addTask(task)
  return task
}

/** Pass `simulateFailure: true` to test optimistic revert (rare random fail optional) */
export async function updateTask(
  token: string,
  taskId: string,
  patch: Partial<{
    title: string
    description: string | null
    status: TaskStatus
    priority: TaskPriority
    assignee_id: string | null
    due_date: string | null
    sort_rank: number
  }>,
  options?: { simulateFailure?: boolean },
): Promise<Task> {
  await delay(options?.simulateFailure ? 400 : NETWORK_DELAY_MS)
  if (options?.simulateFailure) {
    throw new MockApiError('request failed', 500)
  }
  const uid = requireAuth(token)
  const t = store.getTask(taskId)
  if (!t) throw new MockApiError('not found', 404)
  if (!userCanAccessProject(uid, t.project_id)) {
    throw new MockApiError('forbidden', 403)
  }
  let effective: typeof patch = patch
  if (patch.status !== undefined && patch.sort_rank === undefined && patch.status !== t.status) {
    effective = {
      ...patch,
      sort_rank: nextSortRankForProjectStatus(t.project_id, patch.status),
    }
  }
  const updated = store.updateTask(taskId, effective)
  if (!updated) throw new MockApiError('not found', 404)
  return updated
}

export async function deleteTask(token: string, taskId: string): Promise<void> {
  await delay()
  const uid = requireAuth(token)
  const t = store.getTask(taskId)
  if (!t) throw new MockApiError('not found', 404)
  const p = store.getProject(t.project_id)
  if (!p) throw new MockApiError('not found', 404)
  const owner = p.owner_id === uid
  const creator = t.created_by === uid
  if (!owner && !creator) throw new MockApiError('forbidden', 403)
  store.deleteTask(taskId)
}

export function listUsersPublic(): UserPublic[] {
  return store.listUsers().map(toPublic)
}

/** Call on app load when restoring auth from localStorage */
export function syncAuthSession(token: string, userId: string): void {
  store.setSession(token, userId)
}

export function revokeSession(token: string): void {
  store.removeSession(token)
}
