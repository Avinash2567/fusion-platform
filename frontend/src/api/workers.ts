import { request } from './client'
import type { UpdateWorkerAvailabilityRequest, WorkerResponse } from './types'

export const listWorkers = (signal?: AbortSignal) => request<WorkerResponse[]>('/workers', { signal })

export const getWorker = (id: number, signal?: AbortSignal) => request<WorkerResponse>(`/workers/${id}`, { signal })

export const updateWorkerAvailability = (id: number, body: UpdateWorkerAvailabilityRequest) =>
  request<WorkerResponse>(`/workers/${id}/availability`, { method: 'PUT', body })
