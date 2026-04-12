/**
 * HTTP client for the Taskflow API: builds URLs from `urls.ts`, attaches Bearer token, unwraps `{ success, data }`.
 */
import type { AuthResponse, Project, Task, TaskPriority, TaskStatus, UserPublic } from '../mock/types'
import { API_URLS, buildPath, type EndpointDef } from './urls'

const DEFAULT_BASE = 'http://localhost:4001';

function getBaseUrl(): string {
  const raw = process.env.REACT_APP_API_URL
  if (raw != null && String(raw).trim() !== '') {
    return String(raw).trim().replace(/\/$/, '')
  }
  return DEFAULT_BASE
}

export class ApiError extends Error {
  status: number
  fields?: Record<string, string>

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}

export type ApiRequestOptions = {
  body?: unknown
  pathParams?: Record<string, string>
  query?: Record<string, string | number | boolean | undefined | null>
  token?: string | null
  signal?: AbortSignal
}

/**
 * Single entry for HTTP calls: resolves endpoint + optional body, path/query params, and auth header.
 * Expects backend envelope `{ success, message, data }`.
 */
export async function apiRequest<T>(endpoint: EndpointDef, options: ApiRequestOptions = {}): Promise<T> {
  const base = getBaseUrl()
  let path = buildPath(endpoint.path, options.pathParams ?? {})
  const q = new URLSearchParams()
  if (options.query) {
    for (const [k, v] of Object.entries(options.query)) {
      if (v === undefined || v === null || v === '') continue
      q.set(k, String(v))
    }
  }
  const qs = q.toString()
  if (qs) path += `?${qs}`

  const headers: Record<string, string> = {
    Accept: 'application/json',
  }
  const method = endpoint.method
  if (method === 'POST' || method === 'PATCH') {
    headers['Content-Type'] = 'application/json'
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`
  }

  const init: RequestInit = {
    method,
    headers,
    signal: options.signal,
  }
  if ((method === 'POST' || method === 'PATCH') && options.body !== undefined) {
    init.body = JSON.stringify(options.body)
  }

  let res: Response
  try {
    res = await fetch(`${base}${path}`, init)
  } catch {
    throw new ApiError('Network error  - Check your network connection', 0)
  }

  const text = await res.text()
  let json: unknown = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    throw new ApiError('Invalid response from server', res.status || 500)
  }

  // Validation errors (400) use a flat `{ error, fields }` body instead of the success envelope.
  if (json && typeof json === 'object' && !Array.isArray(json)) {
    const flat = json as { error?: unknown; fields?: unknown }
    if (
      typeof flat.error === 'string' &&
      flat.fields !== null &&
      typeof flat.fields === 'object' &&
      !Array.isArray(flat.fields)
    ) {
      throw new ApiError(
        flat.error,
        res.status,
        flat.fields as Record<string, string>,
      )
    }
  }

  const envelope = json as {
    success?: boolean
    message?: string
    data?: unknown
  }
  if (!envelope || typeof envelope.success !== 'boolean') {
    throw new ApiError('Invalid response from server', res.status || 500)
  }

  if (!envelope.success) {
    const data = envelope.data as { fields?: Record<string, string> } | null | undefined
    throw new ApiError(
      envelope.message || 'Request failed',
      res.status,
      data?.fields,
    )
  }

  return envelope.data as T
}

// ——— Domain helpers (call `apiRequest` with `API_URLS`) ———

export async function loginApi(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>(API_URLS.LOGIN, {
    body: { email: email.trim().toLowerCase(), password },
  })
}

/** Register does not issue a JWT; sign in via `loginApi` afterward. */
export type RegisterResponse = { user: UserPublic }

export async function registerApi(
  name: string,
  email: string,
  password: string,
): Promise<RegisterResponse> {
  return apiRequest<RegisterResponse>(API_URLS.REGISTER, {
    body: {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    },
  })
}

export async function listUsersApi(token: string): Promise<{ users: UserPublic[] }> {
  return apiRequest(API_URLS.USERS_LIST, { token })
}

export type PaginatedProjects = {
  projects: Project[]
  total: number
  page: number
  limit: number
}

export async function listProjectsApi(
  token: string,
  opts?: { page?: number; limit?: number },
): Promise<PaginatedProjects> {
  return apiRequest<PaginatedProjects>(API_URLS.PROJECTS_LIST, {
    token,
    query: { page: opts?.page, limit: opts?.limit },
  })
}

export async function getProjectApi(token: string, projectId: string): Promise<Project> {
  return apiRequest<Project>(API_URLS.PROJECT_GET, {
    token,
    pathParams: { id: projectId },
  })
}

export async function createProjectApi(
  token: string,
  body: { name: string; description?: string },
): Promise<Project> {
  return apiRequest<Project>(API_URLS.PROJECT_CREATE, { token, body })
}

export type TaskListResponse = {
  tasks: Task[]
  total: number
  page: number
  limit: number
  status_counts: Record<TaskStatus, number>
}

export async function listProjectTasksApi(
  token: string,
  projectId: string,
  query?: {
    status?: TaskStatus
    assignee?: string
    page?: number
    limit?: number
  },
): Promise<TaskListResponse> {
  return apiRequest<TaskListResponse>(API_URLS.PROJECT_TASKS_LIST, {
    token,
    pathParams: { projectId },
    query: {
      status: query?.status,
      assignee: query?.assignee,
      page: query?.page,
      limit: query?.limit,
    },
  })
}

export async function createTaskApi(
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
  return apiRequest<Task>(API_URLS.PROJECT_TASK_CREATE, {
    token,
    pathParams: { projectId },
    body,
  })
}

export async function updateTaskApi(
  token: string,
  taskId: string,
  patch: Partial<{
    title: string
    description: string | null
    status: TaskStatus
    priority: TaskPriority
    assignee_id: string | null
    due_date: string | null
  }>,
): Promise<Task> {
  return apiRequest<Task>(API_URLS.TASK_UPDATE, {
    token,
    pathParams: { id: taskId },
    body: patch,
  })
}

export async function deleteTaskApi(token: string, taskId: string): Promise<void> {
  await apiRequest<null>(API_URLS.TASK_DELETE, {
    token,
    pathParams: { id: taskId },
  })
}
