import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck } from 'lucide-react'
import { ApiError } from '@/api/client'
import { listBookings } from '@/api/bookings'
import type { BookingResponse, BookingStatus } from '@/api/types'
import { BookingStatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatDateTime, formatINR } from '@/lib/format'

type StatusFilter = 'ALL' | BookingStatus
const BOOKING_STATUSES: BookingStatus[] = ['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'DISPUTED']

export function AdminBookingsPage() {
  const [bookings, setBookings] = useState<BookingResponse[]>([])
  const [filter, setFilter] = useState<StatusFilter>('ALL')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    listBookings()
      .then((result) => {
        if (active) setBookings(Array.isArray(result) ? result : [])
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(cause instanceof ApiError
          ? cause.status === 404 || cause.status === 405
            ? 'The booking list endpoint is not available yet.'
            : cause.message
          : 'Unable to load platform bookings.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return bookings.filter((booking) => {
      if (filter !== 'ALL' && booking.status !== filter) return false
      if (!normalized) return true
      return [
        String(booking.id),
        String(booking.workerId),
        String(booking.customerId),
        booking.serviceCategory,
        booking.jobDescription,
      ].some((value) => value.toLowerCase().includes(normalized))
    })
  }, [bookings, filter, query])

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-admin-accent">Operations</p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">Bookings Oversight</h1>
      </header>
      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <label className="w-full lg:max-w-sm">
          <span className="sr-only">Search bookings</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search ID, worker, customer, or job" className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2" />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter bookings by status">
          <FilterButton active={filter === 'ALL'} onClick={() => setFilter('ALL')}>All</FilterButton>
          {BOOKING_STATUSES.map((status) => (
            <FilterButton key={status} active={filter === status} onClick={() => setFilter(status)}>{status.replaceAll('_', ' ')}</FilterButton>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No bookings found" description={error ? 'The platform booking list could not be loaded.' : 'No bookings match this status and search.'} icon={<CalendarCheck className="size-10" />} />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-admin-canvas text-xs uppercase tracking-wide text-stone-600">
              <tr><th className="px-4 py-3">Booking</th><th className="px-4 py-3">Customer / worker</th><th className="px-4 py-3">Service</th><th className="px-4 py-3">Scheduled</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {filtered.map((booking) => (
                <tr key={booking.id}>
                  <td className="px-4 py-4 font-semibold tabular-nums">#{booking.id}</td>
                  <td className="px-4 py-4 text-stone-700">C{booking.customerId} / W{booking.workerId}</td>
                  <td className="px-4 py-4">{booking.serviceCategory.replaceAll('_', ' ')}</td>
                  <td className="px-4 py-4 tabular-nums">{formatDateTime(booking.scheduledTime)}</td>
                  <td className="px-4 py-4 font-semibold tabular-nums">{formatINR(booking.totalAmount)}</td>
                  <td className="px-4 py-4"><BookingStatusBadge status={booking.status} /></td>
                  <td className="px-4 py-4 text-right"><Link to={`/bookings/${booking.id}`} className="font-semibold text-admin-primary hover:underline">View Tracker</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function FilterButton({ active, children, onClick }: { active: boolean; children: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${active ? 'border-admin-primary bg-admin-primary text-white' : 'border-stone-300 bg-white text-stone-700 hover:bg-admin-canvas'}`}>
      {children}
    </button>
  )
}
