import { request } from './client'
import type { AuthResponse, CurrentUserResponse, LoginRequest, RegisterRequest } from './types'

export const register = (body: RegisterRequest) =>
  request<AuthResponse>('/auth/register', { method: 'POST', body, auth: false })

export const login = (body: LoginRequest) =>
  request<AuthResponse>('/auth/login', { method: 'POST', body, auth: false })

/** GET /auth/me returns only { email }. */
export const fetchCurrentUser = () => request<CurrentUserResponse>('/auth/me')
