import { request } from './client'
import type {
  DisputeSummaryResponse,
  FairPriceRequest,
  FairPriceResponse,
  SmartMatchRequest,
  SmartMatchResponse,
} from './types'

// The AI endpoints return HTTP 200 even when Gemini fails (empty matches, a rate of 0,
// or a null `issue`). Callers must check for those fallbacks.
export const smartMatch = (body: SmartMatchRequest) =>
  request<SmartMatchResponse>('/ai/smart-match', { method: 'POST', body })

export const fairPrice = (body: FairPriceRequest) =>
  request<FairPriceResponse>('/ai/fair-price', { method: 'POST', body })

export const disputeSummary = (bookingId: number) =>
  request<DisputeSummaryResponse>(`/ai/dispute-summary/${bookingId}`)

export interface AiChatResponse {
  reply: string
  fallback: boolean
}

export const chatWithAi = (message: string, context?: string) =>
  request<AiChatResponse>('/ai/chat', {
    method: 'POST',
    body: { message, ...(context ? { context } : {}) },
  })
