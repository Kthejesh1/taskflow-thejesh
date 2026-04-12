export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'

export interface User {
  id: string
  name: string
  email: string
  /** Plain text for mock only */
  password: string
  created_at: string
}

export interface Project {
  id: string
  name: string
  description: string | null
  owner_id: string
  created_at: string
  /** Owner display name; returned by list/create/get/update project APIs. */
  owner_name?: string
}

export interface Task {
  id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  project_id: string
  assignee_id: string | null
  due_date: string | null
  created_at: string
  updated_at: string
  created_by: string
}

export interface UserPublic {
  id: string
  name: string
  email: string
}

export interface AuthResponse {
  token: string
  user: UserPublic
}
