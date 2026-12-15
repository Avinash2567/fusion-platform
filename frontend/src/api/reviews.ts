import { request } from './client'

export interface WorkerReview {
  id: number
  customerName: string
  rating: number
  comment: string
  createdAt: string
}

export interface ReviewResponse extends WorkerReview {
  bookingId: number
  workerId: number
  customerId: number
}

export interface CreateReviewRequest {
  bookingId: number
  rating: number
  comment: string
}

export const listWorkerReviews = (workerId: number, signal?: AbortSignal) =>
  request<WorkerReview[]>(`/reviews/worker/${workerId}`, { signal })

export const createReview = (payload: CreateReviewRequest) =>
  request<ReviewResponse>('/reviews', { method: 'POST', body: payload })

export const getMyReviews = () => request<ReviewResponse[]>('/reviews/my')
