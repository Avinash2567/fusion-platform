import { request } from './client'
import type { SkillCategory, UpdateWorkerAvailabilityRequest, WorkerResponse } from './types'

export interface UpdateWorkerProfileRequest {
  skillCategory: SkillCategory
  hourlyRate: number
  experienceYears: number
  serviceArea: string
}

export const listWorkers = (signal?: AbortSignal) => request<WorkerResponse[]>('/workers', { signal })

export const getWorker = (id: number, signal?: AbortSignal) => request<WorkerResponse>(`/workers/${id}`, { signal })

export const updateWorkerAvailability = (id: number, body: UpdateWorkerAvailabilityRequest) =>
  request<WorkerResponse>(`/workers/${id}/availability`, { method: 'PUT', body })

export const updateWorkerProfile = (id: number, payload: UpdateWorkerProfileRequest) =>
  request<WorkerResponse>(`/workers/${id}/profile`, { method: 'PUT', body: payload })
