import { request } from './client'
import type { SkillCategory } from './types'

export interface AdminWorkerSummary {
  id: number
  userId: number
  fullName: string
  email: string
  skillCategory: SkillCategory
}

export interface AdminCustomerSummary {
  id: number
  fullName: string
  email: string
  phone: string
}

export interface AdminOverviewResponse {
  userCount: number
  workerCount: number
  customerCount: number
  bookingCount: number
  openDisputes: number
  escrowTotal: number
  workerShare: number
  coopShare: number
  pendingWelfareClaims: number
  pendingCertificates: number
  workers: AdminWorkerSummary[]
  customers: AdminCustomerSummary[]
}

export interface AdminPolicies {
  workerSharePercentage: number
  coopSharePercentage: number
}

export interface AdminPolicySettings {
  platformFeePercent: number
  workerPayoutPercent: number
  welfarePoolPercent: number
  escrowAutoReleaseHours: number
  disputeWindowDays: number
  workerSelfSignupEnabled: boolean
  aiFallbackEnabled: boolean
}

export const getAdminOverview = () => request<AdminOverviewResponse>('/admin/overview')

export const getAdminPolicies = () => request<AdminPolicySettings>('/admin/policies')

export const updateAdminPolicies = (payload: AdminPolicySettings) =>
  request<AdminPolicySettings>('/admin/policies', { method: 'PUT', body: payload })
