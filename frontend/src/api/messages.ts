import { request } from './client'

export interface BookingMessage {
  id: number
  bookingId: number
  senderId: number
  content: string
  createdAt: string
}

export const getBookingMessages = (bookingId: number) =>
  request<BookingMessage[]>(`/bookings/${bookingId}/messages`)

export const sendBookingMessage = (bookingId: number, content: string) =>
  request<BookingMessage>(`/bookings/${bookingId}/messages`, {
    method: 'POST',
    body: { content },
  })
