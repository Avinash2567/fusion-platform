import { request } from './client'
import type { AuthResponse, CurrentUserResponse, LoginRequest, RegisterRequest } from './types'

export interface UpdateMeRequest {
  fullName?: string
  phone?: string
}

export const register = (body: RegisterRequest) =>
  request<AuthResponse>('/auth/register', { method: 'POST', body, auth: false })

export const login = (body: LoginRequest) =>
  request<AuthResponse>('/auth/login', { method: 'POST', body, auth: false })

/** GET /auth/me returns email, fullName, and phone; the role remains in the login session. */
export const fetchCurrentUser = () => request<CurrentUserResponse>('/auth/me')

export const updateMe = (payload: UpdateMeRequest) =>
  request<CurrentUserResponse>('/auth/me', { method: 'PUT', body: payload })
