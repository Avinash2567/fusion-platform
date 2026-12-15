import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Search, Scale } from 'lucide-react'
import { listBookings } from '@/api/bookings'
import { ApiError } from '@/api/client'
import { createDispute, getDispute, listDisputes } from '@/api/disputes'
import type { BookingResponse, DisputeResponse, DisputeStatus } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { DisputeStatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatDateTime } from '@/lib/format'

type StatusFilter = 'ALL' | DisputeStatus

export function DisputesPage() {
  const [disputes, setDisputes] = useState<DisputeResponse[]>([])
  const [completedOrDisputedBookings, setCompletedOrDisputedBookings] = useState<BookingResponse[]>([])
  const [filter, setFilter] = useState<StatusFilter>('ALL')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [lookupId, setLookupId] = useState('')
  const [bookingId, setBookingId] = useState('')
  const [reason, setReason] = useState('')
  const [description, setDescription] = useState('')
  const [attachmentName, setAttachmentName] = useState('')

  useEffect(() => {
    let active = true
    Promise.allSettled([listDisputes(), listBookings()])
      .then(([disputeResult, bookingResult]) => {
        if (!active) return
        if (disputeResult.status === 'fulfilled') {
          setDisputes(Array.isArray(disputeResult.value) ? disputeResult.value : [])
        } else {
          setError(disputeResult.reason instanceof ApiError
            ? disputeResult.reason.status === 404 || disputeResult.reason.status === 405
              ? 'The dispute list endpoint is not available yet. You can look up a dispute directly by ID.'
              : disputeResult.reason.message
            : 'Unable to load disputes. You can look up a dispute directly by ID.')
        }
        if (bookingResult.status === 'fulfilled') {
          setCompletedOrDisputedBookings(
            (Array.isArray(bookingResult.value) ? bookingResult.value : [])
              .filter((booking) => booking.status === 'COMPLETED' || booking.status === 'DISPUTED'),
          )
        } else if (disputeResult.status === 'fulfilled') {
          setError(bookingResult.reason instanceof ApiError ? bookingResult.reason.message : 'Booking list is unavailable, so new disputes cannot be submitted right now.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const visibleDisputes = useMemo(
    () => filter === 'ALL' ? disputes : disputes.filter((dispute) => dispute.status === filter),
    [disputes, filter],
  )

  const lookupDispute = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const id = Number(lookupId)
    if (!Number.isInteger(id) || id < 1) {
      setError('Enter a valid dispute ID.')
      return
    }
    setError(null)
    try {
      const dispute = await getDispute(id)
      setDisputes((current) => [dispute, ...current.filter((item) => item.id !== dispute.id)])
      setFilter('ALL')
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Dispute lookup failed.')
    }
  }

  const submitDispute = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const selectedBookingId = Number(bookingId)
    if (!completedOrDisputedBookings.some((booking) => booking.id === selectedBookingId)) {
      setError('Select a completed or already-disputed booking.')
      return
    }
    const attachmentNote = attachmentName.trim()
      ? `\n\nAttachment filename: ${attachmentName.trim()} (filename noted only; no file was uploaded).`
      : ''
    const fullDescription = `${description.trim()}${attachmentNote}`
    if (fullDescription.length > 1000) {
      setError('Description plus attachment filename note must be 1000 characters or fewer.')
      return
    }
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const created = await createDispute({
        bookingId: selectedBookingId,
        reason: reason.trim(),
        description: fullDescription,
      })
      setDisputes((current) => [created, ...current])
      setBookingId('')
      setReason('')
      setDescription('')
      setAttachmentName('')
      setSuccess(`Dispute #${created.id} was submitted.`)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Dispute could not be submitted.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-customer-primary">Co-op support</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">Disputes</h1>
        <p className="mt-2 text-slate-600">Track an open case or raise a concern about an eligible booking.</p>
      </header>

      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}
      {success && <Toast message={success} variant="success" onDismiss={() => setSuccess(null)} />}

      <Card className="border-customer-card-border p-5">
        <h2 className="mb-3 font-semibold text-slate-900">Look up a dispute by ID</h2>
        <form onSubmit={lookupDispute} className="flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="dispute-lookup-id">Dispute ID</label>
          <input id="dispute-lookup-id" inputMode="numeric" value={lookupId} onChange={(event) => setLookupId(event.target.value)} placeholder="Dispute ID" className="min-w-0 flex-1 rounded-lg border border-customer-card-border px-3 py-2" />
          <Button type="submit" variant="secondary" leftIcon={<Search className="size-4" />}>Look up</Button>
        </form>
      </Card>

      <Card className="border-customer-card-border p-5">
        <div className="mb-4 flex items-center gap-2">
          <AlertTriangle className="size-5 text-amber-600" />
          <h2 className="text-lg font-semibold text-slate-900">Raise a dispute</h2>
        </div>
        {completedOrDisputedBookings.length === 0 ? (
          <p className="text-sm text-slate-600">No completed bookings are available for dispute submission.</p>
        ) : (
          <form onSubmit={submitDispute} className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-slate-700">
              Booking
              <select required value={bookingId} onChange={(event) => setBookingId(event.target.value)} className="w-full rounded-lg border border-customer-card-border bg-white px-3 py-2">
                <option value="">Select a booking</option>
                {completedOrDisputedBookings.map((booking) => <option key={booking.id} value={booking.id}>Booking #{booking.id}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700">
              Reason
              <input required maxLength={255} value={reason} onChange={(event) => setReason(event.target.value)} className="w-full rounded-lg border border-customer-card-border px-3 py-2" />
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700 sm:col-span-2">
              Description
              <textarea required maxLength={1000} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full rounded-lg border border-customer-card-border px-3 py-2" />
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700 sm:col-span-2">
              Attachment filename (optional; filename note only)
              <input maxLength={255} value={attachmentName} onChange={(event) => setAttachmentName(event.target.value)} placeholder="e.g. service-photo.jpg (file is not uploaded)" className="w-full rounded-lg border border-customer-card-border px-3 py-2" />
            </label>
            <div className="sm:col-span-2">
              <Button type="submit" loading={saving} disabled={saving || !bookingId || !reason.trim() || !description.trim()}>Submit dispute</Button>
            </div>
          </form>
        )}
      </Card>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-slate-900">Your cases</h2>
          <label className="text-sm text-slate-600">
            Status
            <select value={filter} onChange={(event) => setFilter(event.target.value as StatusFilter)} className="ml-2 rounded-lg border border-customer-card-border bg-white px-3 py-2">
              <option value="ALL">All</option>
              <option value="OPEN">Open</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </label>
        </div>
        {loading ? (
          <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
        ) : visibleDisputes.length === 0 ? (
          <EmptyState title="No disputes found" description={error ? 'The dispute list is unavailable. Use the ID lookup above to open a known case.' : 'No cases match this status filter.'} icon={<Scale className="size-10" />} />
        ) : (
          <div className="space-y-3">
            {visibleDisputes.map((dispute) => (
              <Card key={dispute.id} className="flex flex-col gap-3 border-customer-card-border p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <Link to={`/disputes/${dispute.id}`} className="font-semibold text-customer-primary hover:underline">Dispute #{dispute.id}: {dispute.reason}</Link>
                  <p className="text-sm text-slate-600">Booking #{dispute.bookingId} · {formatDateTime(dispute.createdAt)}</p>
                  <p className="line-clamp-2 text-sm text-slate-600">{dispute.description}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <DisputeStatusBadge status={dispute.status} />
                  <Link to={`/disputes/${dispute.id}`} className="text-sm font-semibold text-customer-primary hover:underline">View case</Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
