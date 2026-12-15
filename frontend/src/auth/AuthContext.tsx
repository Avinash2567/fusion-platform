import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as authApi from '@/api/auth'
import { setUnauthorizedHandler } from '@/api/client'
import type { LoginRequest, RegisterRequest, Role } from '@/api/types'
import {
  SESSION_KEY,
  clearSession,
  getTokenExpiry,
  loadSession,
  saveSession,
  type Session,
} from './session'

const EXPIRED_NOTICE = 'Your session has expired. Sign in again to continue.'

interface AuthContextValue {
  session: Session | null
  isAuthenticated: boolean
  /** Shown on the login page after an automatic sign-out. */
  notice: string | null
  login: (request: LoginRequest, expectedRole?: Role) => Promise<Session>
  register: (request: RegisterRequest) => Promise<Session>
  logout: () => void
  hasRole: (...roles: Role[]) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => loadSession())
  const [notice, setNotice] = useState<string | null>(null)

  const expire = useCallback(() => {
    clearSession()
    setSession(null)
    setNotice(EXPIRED_NOTICE)
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setSession(null)
    setNotice(null)
  }, [])

  const establish = useCallback((response: { token: string; userId: number; email: string; role: Role }) => {
    const next: Session = {
      token: response.token,
      userId: response.userId,
      email: response.email,
      role: response.role,
    }
    saveSession(next)
    setSession(next)
    setNotice(null)
    return next
  }, [])

  const login = useCallback(
    async (request: LoginRequest, expectedRole?: Role) => {
      const response = await authApi.login(request)
      if (expectedRole && response.role !== expectedRole) {
        return {
          token: response.token,
          userId: response.userId,
          email: response.email,
          role: response.role,
        }
      }
      return establish(response)
    },
    [establish],
  )
  const register = useCallback(
    async (request: RegisterRequest) => establish(await authApi.register(request)),
    [establish],
  )

  // Any authenticated request that returns 401 ends the session.
  useEffect(() => {
    setUnauthorizedHandler(expire)
    return () => setUnauthorizedHandler(null)
  }, [expire])

  // Sign out automatically when the JWT expires (the backend issues 24h tokens).
  useEffect(() => {
    if (!session) return
    const expiry = getTokenExpiry(session.token)
    if (expiry === null) return
    const timer = window.setTimeout(expire, Math.max(expiry - Date.now(), 0))
    return () => window.clearTimeout(timer)
  }, [session, expire])

  // Keep multiple tabs in sync.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === SESSION_KEY) setSession(loadSession())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isAuthenticated: session !== null,
      notice,
      login,
      register,
      logout,
      hasRole: (...roles) => session !== null && roles.includes(session.role),
    }),
    [session, notice, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
