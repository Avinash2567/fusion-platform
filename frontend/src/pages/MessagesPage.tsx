import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MessageCircle, Send } from 'lucide-react'
import { ApiError } from '@/api/client'
import { listBookings } from '@/api/bookings'
import { getBookingMessages, sendBookingMessage, type BookingMessage } from '@/api/messages'
import type { BookingResponse } from '@/api/types'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatDateTime } from '@/lib/format'

export function MessagesPage() {
  const { session } = useAuth()
  const [bookings, setBookings] = useState<BookingResponse[]>([])
  const [bookingListError, setBookingListError] = useState<string | null>(null)
  const [bookingIdInput, setBookingIdInput] = useState('')
  const [activeBookingId, setActiveBookingId] = useState<number | null>(null)
  const [messages, setMessages] = useState<BookingMessage[]>([])
  const [messageText, setMessageText] = useState('')
  const [loadingBookings, setLoadingBookings] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestId = useRef(0)

  useEffect(() => {
    let active = true
    listBookings()
      .then((result) => {
        if (active) setBookings(Array.isArray(result) ? result : [])
      })
      .catch((cause: unknown) => {
        if (active) setBookingListError(cause instanceof ApiError ? cause.message : 'Booking list is unavailable. Enter a booking ID to open a message thread.')
      })
      .finally(() => {
        if (active) setLoadingBookings(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (activeBookingId === null) return
    const currentRequest = ++requestId.current
    setLoadingMessages(true)
    setError(null)
    setMessages([])
    getBookingMessages(activeBookingId)
      .then((result) => {
        if (currentRequest === requestId.current) setMessages(Array.isArray(result) ? result : [])
      })
      .catch((cause: unknown) => {
        if (currentRequest !== requestId.current) return
        setError(cause instanceof ApiError ? cause.message : 'Unable to load messages for this booking.')
      })
      .finally(() => {
        if (currentRequest === requestId.current) setLoadingMessages(false)
      })
    return () => {
      requestId.current += 1
    }
  }, [activeBookingId])

  const openThread = () => {
    const bookingId = Number(bookingIdInput)
    if (!Number.isInteger(bookingId) || bookingId < 1) {
      setError('Enter a valid booking ID to open its message thread.')
      return
    }
    setError(null)
    setActiveBookingId(bookingId)
  }

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (activeBookingId === null || !messageText.trim()) return
    setSending(true)
    setError(null)
    try {
      const sent = await sendBookingMessage(activeBookingId, messageText.trim())
      setMessages((current) => [...current, sent])
      setMessageText('')
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Message could not be sent.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-customer-primary">Stay in touch</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">Messages</h1>
        <p className="mt-2 text-slate-600">Choose a booking to view its conversation.</p>
      </header>

      {bookingListError && (
        <Toast
          message={`${bookingListError} Use the booking ID field below if needed.`}
          variant="error"
          onDismiss={() => setBookingListError(null)}
        />
      )}
      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}

      <Card className="space-y-4 border-customer-card-border p-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Booking thread
            <select
              value={bookingIdInput}
              onChange={(event) => setBookingIdInput(event.target.value)}
              className="w-full rounded-lg border border-customer-card-border bg-white px-3 py-2"
              disabled={loadingBookings || bookings.length === 0}
            >
              <option value="">{loadingBookings ? 'Loading bookings…' : 'Select a booking'}</option>
              {bookings.map((booking) => (
                <option key={booking.id} value={booking.id}>
                  Booking #{booking.id} · {booking.status.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </label>
          <Button className="self-end" variant="secondary" onClick={openThread}>Open thread</Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Or enter a booking ID
            <input
              inputMode="numeric"
              value={bookingIdInput}
              onChange={(event) => setBookingIdInput(event.target.value)}
              placeholder="Booking ID"
              className="w-full rounded-lg border border-customer-card-border px-3 py-2"
            />
          </label>
          <Button className="self-end" onClick={openThread}>Load by ID</Button>
        </div>
      </Card>

      {activeBookingId === null ? (
        <EmptyState
          title="No conversation selected"
          description="Select a booking or enter its ID to open its message thread."
          icon={<MessageCircle className="size-10" />}
        />
      ) : (
        <Card className="border-customer-card-border">
          <div className="border-b border-customer-card-border px-5 py-4">
            <h2 className="font-semibold text-slate-900">Booking #{activeBookingId}</h2>
          </div>
          {loadingMessages ? (
            <div className="space-y-3 p-5"><Skeleton /><Skeleton className="ml-auto w-3/4" /></div>
          ) : messages.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No messages yet" description="Start the conversation with a message below." />
            </div>
          ) : (
            <ol className="max-h-[55vh] space-y-3 overflow-y-auto p-5">
              {messages.map((message) => {
                const ownMessage = message.senderId === session?.userId
                return (
                  <li key={message.id} className={`max-w-[85%] rounded-xl px-4 py-3 ${ownMessage ? 'ml-auto bg-customer-primary text-white' : 'bg-customer-canvas text-slate-900'}`}>
                    <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
                    <p className={`mt-1 text-xs ${ownMessage ? 'text-white/75' : 'text-slate-500'}`}>
                      {ownMessage ? 'You' : 'Booking participant'} · {formatDateTime(message.createdAt)}
                    </p>
                  </li>
                )
              })}
            </ol>
          )}
          <form onSubmit={sendMessage} className="flex gap-2 border-t border-customer-card-border p-4">
            <label className="sr-only" htmlFor="booking-message">Message</label>
            <input
              id="booking-message"
              value={messageText}
              onChange={(event) => setMessageText(event.target.value)}
              maxLength={2000}
              placeholder="Write a message…"
              className="min-w-0 flex-1 rounded-lg border border-customer-card-border px-3 py-2"
              disabled={sending}
            />
            <Button type="submit" loading={sending} disabled={!messageText.trim()} leftIcon={<Send className="size-4" />}>
              Send
            </Button>
          </form>
        </Card>
      )}
    </div>
  )
}
