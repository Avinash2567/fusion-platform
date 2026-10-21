import { request } from './client'
import type { EquityDashboardResponse, EquityTransactionResponse } from './types'

export const getEquityDashboard = (workerId: number, signal?: AbortSignal) =>
  request<EquityDashboardResponse>(`/coop/equity-dashboard/${workerId}`, { signal })

export const getEquityTransactions = (workerId: number, signal?: AbortSignal) =>
  request<EquityTransactionResponse[]>(`/coop/equity-transactions/${workerId}`, { signal })
