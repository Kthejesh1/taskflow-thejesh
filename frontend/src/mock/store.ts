import type { Project, Task, User } from './types'
import { seedProjects, seedTasks, seedUsers } from './seed'

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T
}

let users: User[] = seedUsers.map(clone)
let projects: Project[] = seedProjects.map(clone)
let tasks: Task[] = seedTasks.map(clone)
const tokenToUserId = new Map<string, string>()

export function resetMockStore(): void {
  users = seedUsers.map(clone)
  projects = seedProjects.map(clone)
  tasks = seedTasks.map(clone)
  tokenToUserId.clear()
}

export function listUsers(): User[] {
  return users.map(clone)
}

export function findUserByEmail(email: string): User | undefined {
  const e = email.trim().toLowerCase()
  return users.find((u) => u.email.toLowerCase() === e)
}

export function addUser(user: User): void {
  users.push(clone(user))
}

export function setSession(token: string, userId: string): void {
  tokenToUserId.set(token, userId)
}

export function getUserIdForToken(token: string): string | undefined {
  return tokenToUserId.get(token)
}

export function removeSession(token: string): void {
  tokenToUserId.delete(token)
}

export function listProjects(): Project[] {
  return projects.map(clone)
}

export function getProject(id: string): Project | undefined {
  const p = projects.find((x) => x.id === id)
  return p ? clone(p) : undefined
}

export function addProject(p: Project): void {
  projects.push(clone(p))
}

export function updateProject(id: string, patch: Partial<Project>): Project | undefined {
  const i = projects.findIndex((x) => x.id === id)
  if (i < 0) return undefined
  projects[i] = { ...projects[i], ...patch }
  return clone(projects[i])
}

export function deleteProject(id: string): boolean {
  const i = projects.findIndex((x) => x.id === id)
  if (i < 0) return false
  projects.splice(i, 1)
  tasks = tasks.filter((t) => t.project_id !== id)
  return true
}

export function listTasks(): Task[] {
  return tasks.map(clone)
}

export function getTask(id: string): Task | undefined {
  const t = tasks.find((x) => x.id === id)
  return t ? clone(t) : undefined
}

export function addTask(t: Task): void {
  tasks.push(clone(t))
}

export function updateTask(id: string, patch: Partial<Task>): Task | undefined {
  const i = tasks.findIndex((x) => x.id === id)
  if (i < 0) return undefined
  tasks[i] = {
    ...tasks[i],
    ...patch,
    updated_at: new Date().toISOString(),
  }
  return clone(tasks[i])
}

export function deleteTask(id: string): boolean {
  const i = tasks.findIndex((x) => x.id === id)
  if (i < 0) return false
  tasks.splice(i, 1)
  return true
}

export function userPublic(u: User) {
  return { id: u.id, name: u.name, email: u.email }
}
