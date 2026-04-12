/**
 * Post-login session: JWT + user snapshot in a first-party cookie (not HttpOnly, so the SPA can
 * still send `Authorization: Bearer …`). Same XSS considerations as localStorage; use backend-set
 * HttpOnly cookies + `credentials: 'include'` if you need stricter isolation.
 */
import type { UserPublic } from '../mock/types'

const KEY = 'taskflow_auth'
/** Align with API JWT lifetime (`backend` default `jwtExpiresIn`: 24h). */
const SESSION_MAX_AGE_SEC = 24 * 60 * 60

export interface StoredAuth {
  token: string
  user: UserPublic
}

function readCookieRaw(name: string): string | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const m = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`))
  return m ? m[1] : null
}

function setSessionCookie(name: string, value: string, maxAgeSec: number): void {
  let attrs = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSec}; SameSite=Lax`
  if (window.location.protocol === 'https:') {
    attrs += '; Secure'
  }
  document.cookie = attrs
}

function deleteSessionCookie(name: string): void {
  let attrs = `${encodeURIComponent(name)}=; path=/; max-age=0; SameSite=Lax`
  if (window.location.protocol === 'https:') {
    attrs += '; Secure'
  }
  document.cookie = attrs
}

function parseStoredAuth(raw: string): StoredAuth | null {
  try {
    const data = JSON.parse(raw) as StoredAuth
    if (!data?.token || !data?.user?.id) return null
    return data
  } catch {
    return null
  }
}

export function loadAuth(): StoredAuth | null {
  try {
    const encoded = readCookieRaw(KEY)
    if (encoded) {
      const decoded = decodeURIComponent(encoded.replace(/\+/g, ' '))
      const data = parseStoredAuth(decoded)
      if (data) return data
    }

    // One-time migration from older localStorage sessions.
    const legacy = localStorage.getItem(KEY)
    if (legacy) {
      const data = parseStoredAuth(legacy)
      if (data) {
        saveAuth(data)
        localStorage.removeItem(KEY)
        return data
      }
    }
  } catch {
    return null
  }
  return null
}

export function saveAuth(data: StoredAuth): void {
  const payload = JSON.stringify(data)
  setSessionCookie(KEY, payload, SESSION_MAX_AGE_SEC)
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

export function clearAuth(): void {
  deleteSessionCookie(KEY)
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}
