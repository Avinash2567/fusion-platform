import { request } from './client'
import type { BookingResponse, CreateBookingRequest, UpdateBookingStatusRequest } from './types'

export const listBookings = (signal?: AbortSignal) => request<BookingResponse[]>('/bookings', { signal })

export const createBooking = (body: CreateBookingRequest) =>
  request<BookingResponse>('/bookings', { method: 'POST', body })

export const getBooking = (id: number, signal?: AbortSignal) => request<BookingResponse>(`/bookings/${id}`, { signal })

export const updateBookingStatus = (id: number, body: UpdateBookingStatusRequest) =>
  request<BookingResponse>(`/bookings/${id}/status`, { method: 'PUT', body })
