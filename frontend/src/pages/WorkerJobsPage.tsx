import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '@/api/client'
import { listBookings, updateBookingStatus } from '@/api/bookings'
import type { BookingResponse, BookingStatus } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { BookingStatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { WorkerProfileAccess, useWorkerProfile } from '@/components/worker/WorkerProfileAccess'
import { formatDateTime, formatINR } from '@/lib/format'

type JobTab = 'REQUESTS' | 'MY_JOBS'

const MY_JOB_STATUSES: BookingStatus[] = ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'DISPUTED', 'CANCELLED']

export function WorkerJobsPage() {
  const { profile: worker, loading: profileLoading, lookupLoading, error: profileError, lookupById } = useWorkerProfile()
  const [bookings, setBookings] = useState<BookingResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [tab, setTab] = useState<JobTab>('REQUESTS')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    if (!worker) return
    let active = true
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    listBookings(controller.signal)
      .then((result) => {
        if (active) setBookings((Array.isArray(result) ? result : []).filter((booking) => booking.workerId === worker.id))
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(cause instanceof ApiError
          ? cause.status === 404 || cause.status === 405
            ? 'The booking list endpoint is not available yet. You can try again later.'
            : cause.message
          : 'Unable to load your jobs.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [worker?.id])

  const visibleBookings = useMemo(() => {
    if (tab === 'REQUESTS') return bookings.filter((booking) => booking.status === 'PENDING')
    return bookings.filter((booking) => MY_JOB_STATUSES.includes(booking.status))
  }, [bookings, tab])

  const updateStatus = async (booking: BookingResponse, status: BookingStatus) => {
    setUpdatingId(booking.id)
    setError(null)
    setSuccess(null)
    try {
      const updated = await updateBookingStatus(booking.id, { status })
      setBookings((current) => current.map((item) => item.id === updated.id ? updated : item))
      setSuccess(`Booking #${booking.id} updated to ${status.replaceAll('_', ' ')}.`)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Booking status could not be updated.')
    } finally {
      setUpdatingId(null)
    }
  }

  if (profileLoading) {
    return <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
  }
  if (!worker) {
    return <WorkerProfileAccess loading={profileLoading} lookupLoading={lookupLoading} error={profileError} onLookup={lookupById} />
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-customer-primary">Dispatch center</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">Jobs</h1>
        <p className="mt-2 text-slate-600">Review requests and track accepted work.</p>
      </header>

      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}
      {success && <Toast message={success} variant="success" onDismiss={() => setSuccess(null)} />}

      <div role="tablist" aria-label="Job categories" className="flex gap-2 border-b border-customer-card-border">
        {([
          ['REQUESTS', 'Requests'],
          ['MY_JOBS', 'My Jobs'],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`border-b-2 px-4 py-3 text-sm font-semibold ${tab === value ? 'border-customer-primary text-customer-primary' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3" aria-label="Loading jobs"><Skeleton className="h-32" /><Skeleton className="h-32" /></div>
      ) : visibleBookings.length === 0 ? (
        <EmptyState
          title={tab === 'REQUESTS' ? 'No pending requests' : 'No jobs in this list'}
          description={error ? 'Your job list could not be loaded. The tracker remains available if you have a booking link.' : tab === 'REQUESTS' ? 'New PENDING bookings will appear here.' : 'Accepted, active, completed, disputed, and cancelled jobs will appear here.'}
        />
      ) : (
        <div className="space-y-3">
          {visibleBookings.map((booking) => {
            const nextStatus: BookingStatus | null = booking.status === 'PENDING'
              ? 'ACCEPTED'
              : booking.status === 'ACCEPTED'
                ? 'IN_PROGRESS'
                : booking.status === 'IN_PROGRESS'
                  ? 'COMPLETED'
                  : null
            const nextLabel = booking.status === 'PENDING' ? 'Accept request' : booking.status === 'ACCEPTED' ? 'Start job' : 'Mark completed'
            return (
              <Card key={booking.id} className="space-y-4 border-customer-card-border p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-slate-900">Booking #{booking.id}</h2>
                      <BookingStatusBadge status={booking.status} />
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{booking.serviceCategory.replaceAll('_', ' ')} · {formatDateTime(booking.scheduledTime)}</p>
                  </div>
                  <p className="text-lg font-bold text-slate-900">{formatINR(booking.totalAmount)}</p>
                </div>
                <p className="whitespace-pre-wrap rounded-lg bg-customer-canvas p-4 text-sm text-slate-700">{booking.jobDescription}</p>
                <div className="flex flex-wrap justify-end gap-2">
                  <Link to={`/bookings/${booking.id}`} className="inline-flex items-center rounded-md px-4 py-2 text-sm font-semibold text-customer-primary hover:bg-customer-canvas">View Tracker</Link>
                  {nextStatus && (
                    <Button
                      loading={updatingId === booking.id}
                      disabled={updatingId !== null}
                      onClick={() => void updateStatus(booking, nextStatus)}
                    >
                      {nextLabel}
                    </Button>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
