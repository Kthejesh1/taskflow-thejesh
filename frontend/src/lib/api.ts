import type {
  ApiSimpleError,
  ApiValidationError,
  Project,
  ProjectWithTasks,
  Task,
  TaskPriority,
  TaskStatus,
  User,
} from '../types/api'

const baseUrl = () =>
  (process.env.REACT_APP_API_BASE_URL ?? '').replace(/\/$/, '')

export class ApiError extends Error {
  status: number
  fields?: Record<string, string>
  body?: unknown

  constructor(
    message: string,
    status: number,
    fields?: Record<string, string>,
    body?: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
    this.body = body
  }
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return null
  }
}

function isValidationError(x: unknown): x is ApiValidationError {
  return (
    typeof x === 'object' &&
    x !== null &&
    (x as ApiValidationError).error === 'validation failed' &&
    typeof (x as ApiValidationError).fields === 'object'
  )
}

function isSimpleError(x: unknown): x is ApiSimpleError {
  return (
    typeof x === 'object' &&
    x !== null &&
    typeof (x as ApiSimpleError).error === 'string'
  )
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const { token, headers, ...rest } = options
  const url = `${baseUrl()}${path.startsWith('/') ? path : `/${path}`}`
  const h = new Headers(headers)
  h.set('Accept', 'application/json')
  if (token) h.set('Authorization', `Bearer ${token}`)
  const body = rest.body
  if (body && !(body instanceof FormData) && !h.has('Content-Type')) {
    h.set('Content-Type', 'application/json')
  }
  const res = await fetch(url, { ...rest, headers: h })
  if (res.status === 204) {
    return undefined as T
  }
  const data = await parseJsonSafe(res)
  if (!res.ok) {
    if (isValidationError(data)) {
      throw new ApiError(
        data.error,
        res.status,
        data.fields as Record<string, string>,
        data,
      )
    }
    if (isSimpleError(data)) {
      throw new ApiError(data.error, res.status, undefined, data)
    }
    throw new ApiError('request failed', res.status, undefined, data)
  }
  return data as T
}

export interface AuthResponse {
  token: string
  user: User
}

export interface ProjectsResponse {
  projects: Project[]
}

export interface TasksResponse {
  tasks: Task[]
}

export const api = {
  register(body: { name: string; email: string; password: string }) {
    return apiFetch<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  login(body: { email: string; password: string }) {
    return apiFetch<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  listProjects(token: string) {
    return apiFetch<ProjectsResponse>('/projects', { token })
  },

  createProject(token: string, body: { name: string; description?: string }) {
    return apiFetch<Project>('/projects', {
      method: 'POST',
      token,
      body: JSON.stringify(body),
    })
  },

  getProject(token: string, id: string) {
    return apiFetch<ProjectWithTasks>(`/projects/${id}`, { token })
  },

  updateProject(
    token: string,
    id: string,
    body: { name?: string; description?: string },
  ) {
    return apiFetch<Project>(`/projects/${id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify(body),
    })
  },

  deleteProject(token: string, id: string) {
    return apiFetch<void>(`/projects/${id}`, { method: 'DELETE', token })
  },

  listTasks(
    token: string,
    projectId: string,
    query?: { status?: TaskStatus; assignee?: string },
  ) {
    const q = new URLSearchParams()
    if (query?.status) q.set('status', query.status)
    if (query?.assignee) q.set('assignee', query.assignee)
    const qs = q.toString()
    const path = `/projects/${projectId}/tasks${qs ? `?${qs}` : ''}`
    return apiFetch<TasksResponse>(path, { token })
  },

  createTask(
    token: string,
    projectId: string,
    body: {
      title: string
      description?: string
      priority?: TaskPriority
      assignee_id?: string | null
      due_date?: string | null
    },
  ) {
    return apiFetch<Task>(`/projects/${projectId}/tasks`, {
      method: 'POST',
      token,
      body: JSON.stringify(body),
    })
  },

  updateTask(
    token: string,
    taskId: string,
    body: Partial<{
      title: string
      description: string | null
      status: TaskStatus
      priority: TaskPriority
      assignee_id: string | null
      due_date: string | null
    }>,
  ) {
    return apiFetch<Task>(`/tasks/${taskId}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify(body),
    })
  },

  deleteTask(token: string, taskId: string) {
    return apiFetch<void>(`/tasks/${taskId}`, { method: 'DELETE', token })
  },
}
