import type { UserPublic } from '../mock/types'

const KEY = 'taskflow_auth'

export interface StoredAuth {
  token: string
  user: UserPublic
}

export function loadAuth(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as StoredAuth
    if (!data?.token || !data?.user?.id) return null
    return data
  } catch {
    return null
  }
}

export function saveAuth(data: StoredAuth): void {
  localStorage.setItem(KEY, JSON.stringify(data))
}

export function clearAuth(): void {
  localStorage.removeItem(KEY)
}
