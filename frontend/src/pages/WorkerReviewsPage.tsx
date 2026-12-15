import { useEffect, useMemo, useState } from 'react'
import { Star } from 'lucide-react'
import { ApiError } from '@/api/client'
import { getMyReviews, type ReviewResponse } from '@/api/reviews'
import { WorkerProfileAccess, useWorkerProfile } from '@/components/worker/WorkerProfileAccess'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatDate } from '@/lib/format'

export function WorkerReviewsPage() {
  const { profile, loading: profileLoading, lookupLoading, error: profileError, lookupById } = useWorkerProfile()
  const [reviews, setReviews] = useState<ReviewResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!profile) return
    let active = true
    setLoading(true)
    setError(null)
    getMyReviews()
      .then((result) => {
        if (!active) return
        const allReviews = Array.isArray(result) ? result : []
        setReviews(allReviews.filter((review) => review.workerId === profile.id))
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(cause instanceof ApiError
          ? cause.status === 404 || cause.status === 405
            ? 'The received-review endpoint is not available yet.'
            : cause.message
          : 'Unable to load reviews for your worker profile.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [profile?.id])

  const average = useMemo(
    () => reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0,
    [reviews],
  )

  if (profileLoading) return <div className="space-y-3"><Skeleton className="h-20" /><Skeleton className="h-24" /></div>
  if (!profile) return <WorkerProfileAccess loading={profileLoading} lookupLoading={lookupLoading} error={profileError} onLookup={lookupById} />

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-customer-primary">Customer feedback</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">Worker reviews</h1>
      </header>

      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}

      <Card className="flex flex-wrap items-center gap-4 border-customer-card-border bg-customer-canvas p-5">
        <Star className="size-8 fill-amber-400 text-amber-500" aria-hidden="true" />
        <div>
          <p className="text-2xl font-bold text-slate-900">{reviews.length ? average.toFixed(1) : '—'} <span className="text-base font-medium text-slate-500">/ 5</span></p>
          <p className="text-sm text-slate-600">Average from {reviews.length} received review{reviews.length === 1 ? '' : 's'}</p>
        </div>
      </Card>

      {loading ? (
        <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
      ) : reviews.length === 0 ? (
        <EmptyState title="No reviews received yet" description={error ? 'Reviews could not be loaded from the server.' : 'Customer reviews for your worker profile will appear here.'} icon={<Star className="size-10" />} />
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <Card key={review.id} className="border-customer-card-border p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold text-slate-900">{review.customerName}</h2>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-amber-700">
                  <Star className="size-4 fill-current" aria-hidden="true" /> {review.rating}/5
                </span>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{review.comment}</p>
              <p className="mt-3 text-xs text-slate-500">{formatDate(review.createdAt)} · Booking #{review.bookingId}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
