import { request } from './client'
import type { SkillCategory } from './types'

export interface ServiceResponse {
  id: number
  title: string
  skillCategory: SkillCategory
  description: string
  basePrice: number
  estimatedDurationMinutes: number
  active: boolean
}

export interface ServiceMutationRequest {
  title: string
  skillCategory: SkillCategory
  description: string
  basePrice: number
  estimatedDurationMinutes: number
  active: boolean
}

export const listServices = (category?: SkillCategory, signal?: AbortSignal) => {
  const query = category ? `?category=${encodeURIComponent(category)}` : ''
  return request<ServiceResponse[]>(`/services${query}`, { signal })
}

export const listAllServices = () =>
  request<ServiceResponse[]>('/services?includeAll=true')

export const createService = (payload: ServiceMutationRequest) =>
  request<ServiceResponse>('/services', { method: 'POST', body: payload })

export const updateService = (id: number, payload: ServiceMutationRequest) =>
  request<ServiceResponse>(`/services/${id}`, { method: 'PUT', body: payload })

export const deleteService = (id: number) =>
  request<void>(`/services/${id}`, { method: 'DELETE' })
