import { request } from './client'
import type { CreateEscrowRequest, EscrowResponse } from './types'

export const listPayments = () => request<EscrowResponse[]>('/payments')

export const createEscrow = (body: CreateEscrowRequest) =>
  request<EscrowResponse>('/payments/escrow', { method: 'POST', body })

export const releaseEscrow = (bookingId: number) =>
  request<EscrowResponse>(`/payments/${bookingId}/release`, { method: 'POST' })

export const refundEscrow = (bookingId: number) =>
  request<EscrowResponse>(`/payments/${bookingId}/refund`, { method: 'POST' })
