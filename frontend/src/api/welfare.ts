import { request } from './client'

export type WelfareClaimType = 'MEDICAL' | 'EMERGENCY' | 'TOOL_REPAIR' | 'EDUCATION'

export interface WelfareClaim {
  id: number
  claimType: WelfareClaimType
  amount: number
  description: string
  status: string
  createdAt: string
}

export interface SubmitWelfareClaimRequest {
  claimType: WelfareClaimType
  amount: number
  description: string
}

export interface ResolveWelfareClaimRequest {
  status: 'APPROVED' | 'REJECTED'
  adminNote: string
}

export const getMyWelfareClaims = () => request<WelfareClaim[]>('/welfare-claims/my')

export const listAllWelfareClaims = () => request<WelfareClaim[]>('/welfare-claims')

export const submitWelfareClaim = (payload: SubmitWelfareClaimRequest) =>
  request<WelfareClaim>('/welfare-claims', { method: 'POST', body: payload })

export const resolveWelfareClaim = (id: number, payload: ResolveWelfareClaimRequest) =>
  request<WelfareClaim>(`/welfare-claims/${id}/resolve`, { method: 'PUT', body: payload })
