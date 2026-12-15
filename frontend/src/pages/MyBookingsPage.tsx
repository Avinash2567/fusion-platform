import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { ApiError } from '@/api/client'
import { listBookings } from '@/api/bookings'
import { createEscrow } from '@/api/payments'
import type { BookingResponse, BookingStatus, EscrowStatus } from '@/api/types'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { BookingStatusBadge, EscrowStatusBadge } from '@/components/ui/StatusBadge'
import { formatDateTime, formatINR } from '@/lib/format'

const BOOKING_STATUSES: BookingStatus[] = [
  'PENDING',
  'ACCEPTED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'DISPUTED',
]

export function MyBookingsPage() {
  const navigate = useNavigate()
  const [bookings, setBookings] = useState<BookingResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'ALL'>('ALL')
  const [lookupId, setLookupId] = useState('')
  const [selectedBooking, setSelectedBooking] = useState<BookingResponse | null>(null)
  const [paying, setPaying] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [escrowStatuses, setEscrowStatuses] = useState<Record<number, EscrowStatus>>({})
  const [toast, setToast] = useState<{ message: string; variant: 'success' | 'error' } | null>(null)

  const loadBookings = useCallback(async (signal?: AbortSignal, showLoading = true) => {
    if (showLoading) setLoading(true)
    setListError(null)
    try {
      setBookings(await listBookings(signal))
    } catch (error) {
      if (signal?.aborted || (error instanceof DOMException && error.name === 'AbortError')) return
      const message =
        error instanceof ApiError
          ? error.status === 404 || error.status === 405
            ? `The bookings list endpoint is unavailable (HTTP ${error.status}). Open a booking directly by ID below.`
            : error.message
          : 'Bookings could not be loaded. Open a booking directly by ID below.'
      setListError(message)
      setToast({ message, variant: 'error' })
    } finally {
      if (!signal?.aborted && showLoading) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void loadBookings(controller.signal)
    return () => controller.abort()
  }, [loadBookings])

  const visibleBookings = useMemo(
    () => statusFilter === 'ALL' ? bookings : bookings.filter((booking) => booking.status === statusFilter),
    [bookings, statusFilter],
  )

  function openById(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const id = Number(lookupId.trim())
    if (Number.isSafeInteger(id) && id > 0) navigate(`/bookings/${id}`)
  }

  async function paySelectedEscrow() {
    if (!selectedBooking) return
    setPaying(true)
    setPaymentError(null)
    try {
      const payment = await createEscrow({
        bookingId: selectedBooking.id,
        amount: selectedBooking.totalAmount,
      })
      setEscrowStatuses((current) => ({ ...current, [selectedBooking.id]: payment.status }))
      setToast({
        message: `Escrow request succeeded. Payment status: ${payment.status}.`,
        variant: 'success',
      })
      setSelectedBooking(null)
      await loadBookings(undefined, false)
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Escrow payment could not be created.'
      setPaymentError(message)
      setToast({ message, variant: 'error' })
    } finally {
      setPaying(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {toast && (
        <div className="fixed right-4 top-20 z-40 w-[min(26rem,calc(100vw-2rem))]">
          <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />
        </div>
      )}

      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-customer-primary">Customer workspace</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">My bookings</h1>
        <p className="mt-2 text-sm text-slate-600">Track each service request and its escrow payment status.</p>
      </header>

      <Card className="border border-customer-card-border bg-white p-4">
        <form onSubmit={openById} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="min-w-0 flex-1">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Open a booking directly by ID</span>
            <input
              inputMode="numeric"
              value={lookupId}
              onChange={(event) => setLookupId(event.target.value)}
              placeholder="Booking ID"
              className="w-full rounded-lg border border-customer-card-border px-3 py-2.5 text-sm outline-none focus:border-customer-primary"
            />
          </label>
          <Button type="submit" leftIcon={<Search className="size-4" aria-hidden="true" />}>
            Open booking
          </Button>
          <Button type="button" variant="secondary" onClick={() => void loadBookings()}>
            Refresh list
          </Button>
        </form>
      </Card>

      {listError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <p className="font-semibold">Booking list unavailable</p>
          <p className="mt-1">{listError}</p>
          <p className="mt-2">You can still use the booking ID field above to open an individual tracker.</p>
        </div>
      )}

      {!listError && (
        <div role="tablist" aria-label="Filter bookings by status" className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === 'ALL'}
            onClick={() => setStatusFilter('ALL')}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${
              statusFilter === 'ALL'
                ? 'border-customer-primary bg-customer-primary text-white'
                : 'border-customer-card-border bg-white text-slate-700'
            }`}
          >
            All
          </button>
          {BOOKING_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={statusFilter === status}
              onClick={() => setStatusFilter(status)}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${
                statusFilter === status
                  ? 'border-customer-primary bg-customer-primary text-white'
                  : 'border-customer-card-border bg-white text-slate-700'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Card key={index} className="space-y-3 border border-customer-card-border bg-white p-5">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-9 w-36" />
            </Card>
          ))}
        </div>
      )}

      {!loading && !listError && bookings.length === 0 && (
        <EmptyState
          title="No bookings yet"
          description="Browse workers to find a service, or open a booking directly by ID."
          action={<Link to="/workers" className="font-semibold text-customer-primary underline">Browse workers</Link>}
        />
      )}

      {!loading && !listError && bookings.length > 0 && visibleBookings.length === 0 && (
        <EmptyState
          title={`No ${statusFilter} bookings`}
          description="Choose another status filter to see more bookings."
        />
      )}

      {!loading && !listError && visibleBookings.length > 0 && (
        <div className="space-y-3">
          {visibleBookings.map((booking) => {
            const escrowStatus = escrowStatuses[booking.id]
            const canPay = booking.status === 'PENDING' || booking.status === 'ACCEPTED'
            return (
              <Card key={booking.id} className="border border-customer-card-border bg-white p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-slate-900">Booking #{booking.id}</h2>
                      <BookingStatusBadge status={booking.status} />
                      <Badge tone="info">Worker #{booking.workerId}</Badge>
                    </div>
                    <p className="line-clamp-2 text-sm text-slate-600">{booking.serviceTitle ?? booking.jobDescription}</p>
                    {booking.serviceAddress && <p className="text-xs text-slate-500">{booking.serviceAddress}</p>}
                    <p className="text-xs text-slate-500">Scheduled {formatDateTime(booking.scheduledAt ?? booking.scheduledTime)}</p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-3 sm:items-end">
                    <p className="text-lg font-semibold text-slate-900">{formatINR(booking.totalAmount)}</p>
                    {escrowStatus
                      ? <EscrowStatusBadge status={escrowStatus} />
                      : <span className="text-xs text-slate-500">Payment status not included in booking data</span>}
                    <div className="flex flex-wrap gap-2">
                      <Button variant="secondary" size="sm" onClick={() => navigate(`/bookings/${booking.id}`)}>
                        View Tracker
                      </Button>
                      {canPay && escrowStatus !== 'HELD' && escrowStatus !== 'RELEASED_TO_WORKER' && (
                        <Button
                          size="sm"
                          className="bg-customer-primary text-white hover:bg-customer-primary-hover"
                          onClick={() => {
                            setPaymentError(null)
                            setSelectedBooking(booking)
                          }}
                        >
                          Pay Escrow
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Modal
        open={selectedBooking !== null}
        onClose={() => setSelectedBooking(null)}
        title="Create escrow payment?"
        description={
          selectedBooking
            ? `Create escrow for booking #${selectedBooking.id} in the amount of ${formatINR(selectedBooking.totalAmount)}.`
            : undefined
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelectedBooking(null)} disabled={paying}>
              Cancel
            </Button>
            <Button
              loading={paying}
              onClick={() => void paySelectedEscrow()}
              disabled={!selectedBooking || selectedBooking.totalAmount <= 0}
            >
              Confirm Pay Escrow
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {paymentError && <Toast message={paymentError} variant="error" />}
          <p className="text-sm text-slate-600">
            The backend will confirm whether the escrow request was accepted. This screen will display the returned status.
          </p>
        </div>
      </Modal>
    </div>
  )
}
