import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { User } from '../types/api'
import { clearAuth, loadAuth, saveAuth, type StoredAuth } from '../lib/storage'

interface AuthState {
  token: string | null
  user: User | null
}

interface AuthContextValue extends AuthState {
  setSession: (auth: StoredAuth) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const initial = loadAuth()
  const [token, setToken] = useState<string | null>(initial?.token ?? null)
  const [user, setUser] = useState<User | null>(initial?.user ?? null)

  const setSession = useCallback((auth: StoredAuth) => {
    saveAuth(auth)
    setToken(auth.token)
    setUser(auth.user)
  }, [])

  const logout = useCallback(() => {
    clearAuth()
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo<AuthContextValue>(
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
