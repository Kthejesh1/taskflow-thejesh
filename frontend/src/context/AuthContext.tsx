import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { UserPublic } from '../mock/types'
import { clearAuth, loadAuth, saveAuth, type StoredAuth } from '../lib/storage'
import { revokeSession, syncAuthSession } from '../mock/mockApi'

interface AuthContextValue {
  token: string | null
  user: UserPublic | null
  setSession: (s: StoredAuth) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const initial = loadAuth()
  const [token, setToken] = useState<string | null>(initial?.token ?? null)
  const [user, setUser] = useState<UserPublic | null>(initial?.user ?? null)

  useEffect(() => {
    const s = loadAuth()
    if (s?.token && s?.user?.id) {
      syncAuthSession(s.token, s.user.id)
    }
  }, [])

  const setSession = useCallback((s: StoredAuth) => {
    saveAuth(s)
    setToken(s.token)
    setUser(s.user)
  }, [])

  const logout = useCallback(() => {
    if (token) revokeSession(token)
    clearAuth()
    setToken(null)
    setUser(null)
  }, [token])

  const value = useMemo(
    () => ({
      token,
      user,
      setSession,
      logout,
    }),
    [token, user, setSession, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
