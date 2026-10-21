import { ROLES, type Role } from '@/api/types'

// The backend returns { token, userId, email, role } on login/register and nothing
// else about the user, so that is exactly what we persist.
export interface Session {
  token: string
  userId: number
  email: string
  role: Role
}

export const SESSION_KEY = 'fusion.session'

function decodeBase64Url(input: string): string {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
  const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

/** Expiry of a JWT in epoch milliseconds, or null if it can't be read. */
export function getTokenExpiry(token: string): number | null {
  try {
    const payload: unknown = JSON.parse(decodeBase64Url(token.split('.')[1] ?? ''))
    if (typeof payload === 'object' && payload !== null && 'exp' in payload) {
      const exp = (payload as { exp: unknown }).exp
      if (typeof exp === 'number') return exp * 1000
    }
    return null
  } catch {
    return null
  }
}

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.token === 'string' &&
    typeof v.userId === 'number' &&
    typeof v.email === 'string' &&
    typeof v.role === 'string' &&
    (ROLES as readonly string[]).includes(v.role)
  )
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    /* storage unavailable: session lives in memory only */
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    /* ignore */
  }
}

/** Returns the stored session, or null if missing, malformed or expired. */
export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isSession(parsed)) {
      clearSession()
      return null
    }
    const expiry = getTokenExpiry(parsed.token)
    if (expiry !== null && expiry <= Date.now()) {
      clearSession()
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function getStoredToken(): string | null {
  return loadSession()?.token ?? null
}
