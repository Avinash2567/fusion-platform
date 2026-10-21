import { getStoredToken } from '@/auth/session'

export const API_BASE_URL = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:8080/api/v1'
).replace(/\/+$/, '')

export class ApiError extends Error {
  readonly status: number
  /** Field -> message, only populated if the backend sends Spring's `errors` array. */
  readonly fieldErrors: Record<string, string>

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

// The backend has no global exception handler, so the `message` field of Spring's default
// error body is often blank. These fallbacks keep the UI readable in that case.
const FALLBACK_MESSAGES: Record<number, string> = {
  400: 'Some details are missing or invalid. Check the form and try again.',
  401: 'Your session is no longer valid. Sign in again.',
  403: "You don't have permission to do that.",
  404: "We couldn't find that.",
  409: 'That already exists.',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function toApiError(status: number, data: unknown): ApiError {
  const body = isRecord(data) ? data : {}
  const serverMessage = typeof body.message === 'string' ? body.message.trim() : ''
  const message =
    serverMessage ||
    FALLBACK_MESSAGES[status] ||
    (status >= 500 ? 'Something went wrong on our side. Try again in a moment.' : 'The request failed.')

  const fieldErrors: Record<string, string> = {}
  if (Array.isArray(body.errors)) {
    for (const item of body.errors) {
      if (isRecord(item) && typeof item.field === 'string' && typeof item.defaultMessage === 'string') {
        fieldErrors[item.field] = item.defaultMessage
      }
    }
  }
  return new ApiError(status, message, fieldErrors)
}

let unauthorizedHandler: (() => void) | null = null

/** Called when an authenticated request comes back 401 (expired or invalid token). */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  /** Attach the Bearer token. Set false for login and register. */
  auth?: boolean
  signal?: AbortSignal
}

export async function request<T>(
  path: string,
  { method = 'GET', body, auth = true, signal }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    const token = getStoredToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, `Can't reach the FUSION server. Check that the backend is running at ${API_BASE_URL}.`)
  }

  const text = await response.text()
  let data: unknown
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = undefined
    }
  }

  if (!response.ok) {
    if (response.status === 401 && auth) unauthorizedHandler?.()
    throw toApiError(response.status, data)
  }
  return data as T
}
