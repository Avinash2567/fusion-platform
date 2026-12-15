import { useEffect, useMemo, useState } from 'react'
import { Search, Users } from 'lucide-react'
import { getAdminOverview, type AdminCustomerSummary } from '@/api/admin'
import { ApiError } from '@/api/client'
import { listBookings } from '@/api/bookings'
import type { BookingResponse } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { BookingStatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatDateTime, formatINR } from '@/lib/format'

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomerSummary[]>([])
  const [bookings, setBookings] = useState<BookingResponse[] | null>(null)
  const [expandedCustomer, setExpandedCustomer] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [bookingsLoading, setBookingsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [bookingError, setBookingError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getAdminOverview()
      .then((overview) => {
        if (active) setCustomers(Array.isArray(overview.customers) ? overview.customers : [])
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof ApiError
          ? cause.status === 404 || cause.status === 405
            ? 'The customer directory endpoint is not available yet.'
            : cause.message
          : 'Unable to load the customer directory.')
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
    if (!normalized) return customers
    return customers.filter((customer) =>
      [customer.fullName ?? '', customer.email, customer.phone ?? '', String(customer.id)]
        .some((value) => value.toLowerCase().includes(normalized)),
    )
  }, [customers, query])

  const loadBookings = async () => {
    setBookingsLoading(true)
    setBookingError(null)
    try {
      const result = await listBookings()
      setBookings(Array.isArray(result) ? result : [])
    } catch (cause) {
      setBookingError(cause instanceof ApiError
        ? cause.status === 404 || cause.status === 405
          ? 'Bookings could not be loaded because the list endpoint is unavailable.'
          : cause.message
        : 'Unable to load matching bookings.')
    } finally {
      setBookingsLoading(false)
    }
  }

  const toggleCustomer = async (customer: AdminCustomerSummary) => {
    if (expandedCustomer === customer.id) {
      setExpandedCustomer(null)
      return
    }
    setExpandedCustomer(customer.id)
    setBookingError(null)
    if (bookings !== null) return
    await loadBookings()
  }

  const selectedCustomer = customers.find((customer) => customer.id === expandedCustomer)
  const matchingBookings = selectedCustomer && bookings
    ? bookings.filter((booking) => booking.customerId === selectedCustomer.id)
    : []

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-admin-accent">Directory</p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">Customers Directory</h1>
      </header>

      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}
      {bookingError && <Toast message={bookingError} variant="error" onDismiss={() => setBookingError(null)} />}

      <label className="relative block">
        <span className="sr-only">Search customers</span>
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" aria-hidden="true" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, phone, or ID" className="w-full rounded-lg border border-stone-300 bg-white py-2.5 pl-10 pr-3" />
      </label>

      {loading ? (
        <div className="space-y-3"><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No customers found" description={error ? 'The directory could not be loaded from the admin overview.' : 'No customers match this search.'} icon={<Users className="size-10" />} />
      ) : (
        <div className="space-y-3">
          {filtered.map((customer) => (
            <Card key={customer.id} className="overflow-hidden border-stone-200">
              <button type="button" onClick={() => void toggleCustomer(customer)} aria-expanded={expandedCustomer === customer.id} className="flex w-full flex-wrap items-center justify-between gap-3 p-5 text-left hover:bg-admin-canvas">
                <span>
                  <span className="block font-semibold text-stone-900">{customer.fullName ?? customer.email}</span>
                  <span className="block text-sm text-stone-600">{customer.email}{customer.phone ? ` · ${customer.phone}` : ''}</span>
                </span>
                <span className="text-sm font-medium text-admin-primary">{expandedCustomer === customer.id ? 'Hide bookings' : 'View bookings'}</span>
              </button>
              {expandedCustomer === customer.id && (
                <div className="border-t border-stone-200 bg-stone-50 p-5">
                  <h2 className="mb-3 text-sm font-semibold text-stone-800">Customer bookings</h2>
                  {bookingsLoading ? (
                    <Skeleton className="h-20" />
                  ) : bookingError ? (
                    <EmptyState
                      title="Bookings unavailable"
                      description="The booking list could not be loaded for this customer."
                      action={<Button variant="secondary" size="sm" onClick={() => void loadBookings()}>Retry</Button>}
                    />
                  ) : matchingBookings.length === 0 ? (
                    <EmptyState title="No matching bookings" description="No booking records matched this customer account." />
                  ) : (
                    <ul className="divide-y divide-stone-200">
                      {matchingBookings.map((booking) => (
                        <li key={booking.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                          <div>
                            <p className="font-medium text-stone-900">Booking #{booking.id}</p>
                            <p className="text-sm text-stone-600">{formatDateTime(booking.scheduledTime)} · {formatINR(booking.totalAmount)}</p>
                          </div>
                          <BookingStatusBadge status={booking.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
