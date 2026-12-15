import { useEffect, useState, type FormEvent } from 'react'
import { Star } from 'lucide-react'
import { listBookings } from '@/api/bookings'
import { ApiError } from '@/api/client'
import { createReview, getMyReviews, type ReviewResponse } from '@/api/reviews'
import type { BookingResponse } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatDate } from '@/lib/format'

export function ReviewsPage() {
  const [reviews, setReviews] = useState<ReviewResponse[]>([])
  const [completedBookings, setCompletedBookings] = useState<BookingResponse[]>([])
  const [bookingId, setBookingId] = useState('')
  const [rating, setRating] = useState('5')
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.allSettled([getMyReviews(), listBookings()])
      .then(([reviewResult, bookingResult]) => {
        if (!active) return
        if (reviewResult.status === 'fulfilled') {
          setReviews(Array.isArray(reviewResult.value) ? reviewResult.value : [])
        } else {
          setError(reviewResult.reason instanceof ApiError ? reviewResult.reason.message : 'Unable to load your reviews.')
        }
        if (bookingResult.status === 'fulfilled') {
          setCompletedBookings(
            (Array.isArray(bookingResult.value) ? bookingResult.value : [])
              .filter((booking) => booking.status === 'COMPLETED'),
          )
        } else if (reviewResult.status === 'fulfilled') {
          setError(bookingResult.reason instanceof ApiError ? bookingResult.reason.message : 'Completed bookings are unavailable, so reviews cannot be submitted right now.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const selectedBookingId = Number(bookingId)
    if (!Number.isInteger(selectedBookingId) || !completedBookings.some((booking) => booking.id === selectedBookingId)) {
      setError('Choose one of your completed bookings before submitting a review.')
      return
    }
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const created = await createReview({
        bookingId: selectedBookingId,
        rating: Number(rating),
        comment: comment.trim(),
      })
      setReviews((current) => [created, ...current])
      setBookingId('')
      setComment('')
      setSuccess('Your review was submitted.')
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Your review could not be submitted.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-customer-primary">Community feedback</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">Reviews</h1>
        <p className="mt-2 text-slate-600">Share feedback after a booking is completed.</p>
      </header>

      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}
      {success && <Toast message={success} variant="success" onDismiss={() => setSuccess(null)} />}

      <Card className="border-customer-card-border p-5">
        <h2 className="text-lg font-semibold text-slate-900">Write a review</h2>
        {completedBookings.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">Reviews can be submitted after a booking reaches COMPLETED status.</p>
        ) : (
          <form onSubmit={submitReview} className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-slate-700">
              Completed booking
              <select
                required
                value={bookingId}
                onChange={(event) => setBookingId(event.target.value)}
                className="w-full rounded-lg border border-customer-card-border bg-white px-3 py-2"
              >
                <option value="">Select a booking</option>
                {completedBookings.map((booking) => (
                  <option key={booking.id} value={booking.id}>Booking #{booking.id}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700">
              Rating
              <select value={rating} onChange={(event) => setRating(event.target.value)} className="w-full rounded-lg border border-customer-card-border bg-white px-3 py-2">
                {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} star{value === 1 ? '' : 's'}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700 sm:col-span-2">
              Your feedback
              <textarea
                required
                maxLength={1000}
                rows={4}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                className="w-full rounded-lg border border-customer-card-border px-3 py-2"
                placeholder="What went well?"
              />
            </label>
            <div className="sm:col-span-2">
              <Button type="submit" loading={saving} disabled={saving || !bookingId || !comment.trim()}>Submit review</Button>
            </div>
          </form>
        )}
      </Card>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-slate-900">Your reviews</h2>
        {loading ? (
          <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
        ) : reviews.length === 0 ? (
          <EmptyState title="No reviews written yet" description="Your submitted reviews will appear here." icon={<Star className="size-10" />} />
        ) : (
          reviews.map((review) => (
            <Card key={review.id} className="border-customer-card-border p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-slate-900">Booking #{review.bookingId}</h3>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-amber-700">
                  <Star className="size-4 fill-current" aria-hidden="true" /> {review.rating}/5
                </span>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{review.comment}</p>
              <p className="mt-3 text-xs text-slate-500">Booking #{review.bookingId} · {formatDate(review.createdAt)}</p>
            </Card>
          ))
        )}
      </section>
    </div>
  )
}
