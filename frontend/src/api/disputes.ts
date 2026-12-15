import { request } from './client'
import type { CreateDisputeRequest, DisputeResponse, ResolveDisputeRequest } from './types'

export const listDisputes = () => request<DisputeResponse[]>('/disputes')

export const createDispute = (body: CreateDisputeRequest) =>
  request<DisputeResponse>('/disputes', { method: 'POST', body })

export const getDispute = (id: number, signal?: AbortSignal) => request<DisputeResponse>(`/disputes/${id}`, { signal })

export const resolveDispute = (id: number, body: ResolveDisputeRequest) =>
  request<DisputeResponse>(`/disputes/${id}/resolve`, { method: 'PUT', body })
