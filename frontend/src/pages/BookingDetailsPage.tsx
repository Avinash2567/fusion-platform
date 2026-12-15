import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { getBooking, updateBookingStatus } from '@/api/bookings'
import { getWorker } from '@/api/workers'
import { createEscrow, releaseEscrow, refundEscrow } from '@/api/payments'
import type { BookingResponse, BookingStatus, EscrowStatus, WorkerResponse } from '@/api/types'
import { ApiError } from '@/api/client'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { BookingStatusBadge, EscrowStatusBadge } from '@/components/ui/StatusBadge'
import { Alert, PageLoader } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { Toast } from '@/components/ui/Toast'
import { RaiseDisputeModal } from '@/components/domain/RaiseDisputeModal'
import { formatDateTime, formatINR } from '@/lib/format'
import { SKILL_LABEL } from '@/lib/labels'

const ESCROW_STATUSES: EscrowStatus[] = ['HELD', 'RELEASED_TO_WORKER', 'REFUNDED']

function readEscrowStatus(value: BookingResponse): EscrowStatus | null {
  const raw = (value as BookingResponse & { escrowStatus?: unknown }).escrowStatus
  return typeof raw === 'string' && ESCROW_STATUSES.includes(raw as EscrowStatus)
    ? raw as EscrowStatus
    : null
}

function readCoordinates(value: BookingResponse): { latitude: number; longitude: number; address?: string } | null {
  const { latitude, longitude, serviceAddress } = value
  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) return null
  return {
    latitude,
    longitude,
    ...(serviceAddress ? { address: serviceAddress } : {}),
  }
}

export function BookingDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { session } = useAuth()

  const [booking, setBooking] = useState<BookingResponse | null>(null)
  const [worker, setWorker] = useState<WorkerResponse | null>(null)
  const [escrowStatus, setEscrowStatus] = useState<EscrowStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const [paymentError, setPaymentError] = useState<string | null>(null)

  // Raise dispute modal
  const [raiseDisputeOpen, setRaiseDisputeOpen] = useState(false)
  const [knownDisputeId, setKnownDisputeId] = useState<number | null>(() => {
    const stored = id ? localStorage.getItem(`fusion_dispute_${id}`) : null
    return stored ? Number(stored) : null
  })

  // Action modals
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean
    title: string
    description: string
    confirmLabel: string
    variant?: 'primary' | 'danger'
    action: () => Promise<void>
  } | null>(null)

  const [actionLoading, setActionLoading] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)

  const fetchBookingData = (bookingId: number, signal?: AbortSignal) => {
    setLoading(true)
    setError(null)

    getBooking(bookingId, signal)
      .then((b) => {
        setBooking(b)
        setEscrowStatus(readEscrowStatus(b))
        // Fetch worker information as well
        return getWorker(b.workerId, signal)
          .then((w) => setWorker(w))
          .catch(() => {
            // Worker profile fetch non-fatal if booking exists
          })
      })
      .catch((err) => {
        if (signal?.aborted) return
        if (err instanceof ApiError) {
          setError(err.message)
        } else {
          setError('Unable to load booking details.')
        }
      })
      .finally(() => {
        if (!signal?.aborted) {
          setLoading(false)
        }
      })
  }

  useEffect(() => {
    if (!id || Number.isNaN(Number(id))) {
      setError('Invalid booking identifier specified.')
      setLoading(false)
      return
    }

    const controller = new AbortController()
    fetchBookingData(Number(id), controller.signal)
    return () => controller.abort()
  }, [id])

  if (loading) {
    return <PageLoader label="Loading booking details" />
  }

  if (error || !booking) {
    return (
      <div className="space-y-6">
        <Link
          to="/my-bookings"
          className="inline-flex items-center gap-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors"
        >
          <ArrowLeft className="size-4" aria-hidden /> Back to Bookings
        </Link>
        <Alert tone="danger" title="Booking Not Found or Unauthorized">
          {error ?? 'The requested booking could not be accessed.'}
        </Alert>
        <div>
          <Button variant="secondary" onClick={() => navigate('/my-bookings')}>
            Return to Bookings
          </Button>
        </div>
      </div>
    )
  }

  const isCustomer = session?.role === 'CUSTOMER'
  const isWorker = session?.role === 'WORKER'

  const handleStatusTransition = async (newStatus: BookingStatus) => {
    setActionLoading(true)
    setActionSuccess(null)
    setError(null)
    try {
      const updated = await updateBookingStatus(booking.id, { status: newStatus })
      setBooking(updated)
      setEscrowStatus(readEscrowStatus(updated))
      setActionSuccess(`Booking status updated to ${newStatus}.`)
      setConfirmModal(null)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Failed to update booking status.')
      }
    } finally {
      setActionLoading(false)
    }
  }

  const handleEscrowRelease = async () => {
    setActionLoading(true)
    setActionSuccess(null)
    setError(null)
    try {
      const payment = await releaseEscrow(booking.id)
      setEscrowStatus(payment.status)
      setActionSuccess('Payment released to worker from escrow.')
      setConfirmModal(null)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Failed to release escrow.')
      }
    } finally {
      setActionLoading(false)
    }
  }

  const handleEscrowRefund = async () => {
    setActionLoading(true)
    setActionSuccess(null)
    setError(null)
    try {
      const payment = await refundEscrow(booking.id)
      setEscrowStatus(payment.status)
      setActionSuccess('Refund requested from platform escrow.')
      setConfirmModal(null)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Failed to request escrow refund.')
      }
    } finally {
      setActionLoading(false)
    }
  }

  const handleEscrowCreate = async () => {
    setActionLoading(true)
    setActionSuccess(null)
    setError(null)
    setPaymentError(null)
    try {
      const payment = await createEscrow({ bookingId: booking.id, amount: booking.totalAmount })
      setEscrowStatus(payment.status)
      setActionSuccess(`Escrow payment created successfully. Status: ${payment.status}.`)
      setConfirmModal(null)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to create escrow payment.'
      setError(message)
      setPaymentError(message)
    } finally {
      setActionLoading(false)
    }
  }

  // Visual Timeline steps
  const steps: { label: string; key: BookingStatus }[] = [
    { label: 'Pending', key: 'PENDING' },
    { label: 'Accepted', key: 'ACCEPTED' },
    { label: 'In Progress', key: 'IN_PROGRESS' },
    { label: 'Completed', key: 'COMPLETED' },
  ]

  const statusOrder: Record<BookingStatus, number> = {
    PENDING: 0,
    ACCEPTED: 1,
    IN_PROGRESS: 2,
    COMPLETED: 3,
    CANCELLED: -1,
    DISPUTED: -2,
  }

  const currentStepIndex = statusOrder[booking.status]
  const coordinates = readCoordinates(booking)
  const mapUrl = coordinates
    ? `https://www.openstreetmap.org/?mlat=${coordinates.latitude}&mlon=${coordinates.longitude}#map=16/${coordinates.latitude}/${coordinates.longitude}`
    : null
  const mapEmbedUrl = coordinates
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${coordinates.longitude - 0.01}%2C${coordinates.latitude - 0.01}%2C${coordinates.longitude + 0.01}%2C${coordinates.latitude + 0.01}&layer=mapnik&marker=${coordinates.latitude}%2C${coordinates.longitude}`
    : null
  const canCreateEscrow =
    isCustomer &&
    (booking.status === 'PENDING' || booking.status === 'ACCEPTED') &&
    (escrowStatus === null || escrowStatus === 'REFUNDED')

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Breadcrumb Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors mb-2"
          >
            <ArrowLeft className="size-4" aria-hidden /> Back to Bookings
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-on-surface">
              Booking #{booking.id}
            </h1>
            <BookingStatusBadge status={booking.status} />
          </div>
          <p className="text-xs text-on-surface-variant mt-1">
            Created on {formatDateTime(booking.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {worker && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate(`/workers/${worker.id}`)}
              rightIcon={<ExternalLink className="size-3.5" />}
            >
              View Worker
            </Button>
          )}
        </div>
      </div>

      {actionSuccess && (
        <Alert tone="success" title="Action Completed">
          {actionSuccess}
        </Alert>
      )}

      {error && (
        <Alert tone="danger" title="Operation Notice">
          {error}
        </Alert>
      )}

      {/* Progress Timeline */}
      {currentStepIndex >= 0 ? (
        <Card className="border border-outline-variant/30 bg-surface-container-lowest p-6">
          <div className="relative hidden items-center justify-between sm:flex">
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-outline-variant/30 -translate-y-1/2 z-0" />
            {steps.map((step, idx) => {
              const isPastOrCurrent = currentStepIndex >= idx
              const isCurrent = currentStepIndex === idx
              return (
                <div key={step.key} className="flex flex-col items-center relative z-10">
                  <div
                    className={`size-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${
                      isPastOrCurrent
                        ? 'bg-primary-container text-on-primary ring-4 ring-primary-container/20'
                        : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {isPastOrCurrent && !isCurrent ? (
                      <CheckCircle2 className="size-4" />
                    ) : (
                      idx + 1
                    )}
                  </div>
                  <span
                    className={`text-xs mt-2 font-medium ${
                      isCurrent
                        ? 'text-primary-container font-bold'
                        : isPastOrCurrent
                        ? 'text-on-surface'
                        : 'text-on-surface-variant/60'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              )
            })}
          </div>
          <ol className="space-y-4 sm:hidden">
            {steps.map((step, index) => {
              const isPastOrCurrent = currentStepIndex >= index
              const isCurrent = currentStepIndex === index
              return (
                <li key={step.key} className="flex items-center gap-3">
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      isPastOrCurrent ? 'bg-primary-container text-white' : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {isPastOrCurrent && !isCurrent ? <CheckCircle2 className="size-4" aria-hidden="true" /> : index + 1}
                  </span>
                  <span className={isCurrent ? 'font-semibold text-primary-container' : 'text-on-surface-variant'}>
                    {step.label}{isCurrent ? ' · Current' : ''}
                  </span>
                </li>
              )
            })}
          </ol>
        </Card>
      ) : (
        <Alert
          tone={booking.status === 'CANCELLED' ? 'warning' : 'danger'}
          title={`Booking is ${booking.status}`}
        >
          {booking.status === 'CANCELLED'
            ? 'This engagement has been cancelled. Funds in escrow are eligible for customer refund.'
            : 'A dispute has been raised for this booking. Platform administrators are reviewing project logs.'}
        </Alert>
      )}

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Scope & Timeline Details */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border border-outline-variant/30 bg-surface-container-lowest p-6 space-y-5">
            <h2 className="text-base font-semibold text-on-surface border-b border-outline-variant/20 pb-3">
              Engagement Scope & Requirements
            </h2>

            {booking.serviceTitle && <p className="font-semibold text-on-surface">{booking.serviceTitle}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-surface-container-low border border-outline-variant/20">
                <Wrench className="size-4 text-primary-container shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-on-surface-variant block font-medium">
                    Service Category
                  </span>
                  <span className="font-semibold text-on-surface">
                    {SKILL_LABEL[booking.serviceCategory] ?? booking.serviceCategory}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-surface-container-low border border-outline-variant/20">
                <Clock className="size-4 text-primary-container shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-on-surface-variant block font-medium">
                    Scheduled Time
                  </span>
                  <span className="font-semibold text-on-surface">
                    {formatDateTime(booking.scheduledAt ?? booking.scheduledTime)}
                  </span>
                </div>
              </div>
            </div>

            {booking.serviceAddress && (
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Service Address</h3>
                <p className="text-sm text-on-surface">{booking.serviceAddress}</p>
              </div>
            )}

            <div className="space-y-1.5 pt-2">
              <h3 className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                Job Description
              </h3>
              <p className="text-sm text-on-surface leading-relaxed p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 whitespace-pre-wrap">
                {booking.jobDescription}
              </p>
            </div>

            {booking.completedAt && (
              <div className="text-xs text-on-surface-variant flex items-center gap-1.5 pt-2">
                <CheckCircle2 className="size-4 text-emerald-600" />
                <span>Completed on {formatDateTime(booking.completedAt)}</span>
              </div>
            )}
          </Card>

          {coordinates && mapUrl && (
            <Card className="border border-customer-card-border bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-slate-900">Service location</h2>
                  {coordinates.address && <p className="mt-1 text-sm text-slate-600">{coordinates.address}</p>}
                  <p className="mt-1 text-xs text-slate-500">
                    {coordinates.latitude}, {coordinates.longitude}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setMapOpen(true)}>
                    Preview map
                  </Button>
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-ink-300 bg-white px-3 text-sm font-semibold text-ink-800 hover:bg-ink-50"
                  >
                    OpenStreetMap <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </Card>
          )}

          {/* Assigned Worker / Client Info */}
          {worker && (
            <Card className="border border-outline-variant/30 bg-surface-container-lowest p-6 space-y-4">
              <h2 className="text-base font-semibold text-on-surface border-b border-outline-variant/20 pb-3">
                Assigned Craftsperson
              </h2>

              <div className="flex items-center gap-4">
                <div className="size-14 rounded-2xl bg-primary-container text-on-primary flex items-center justify-center font-bold text-xl shrink-0 shadow-xs">
                  {worker.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-base text-on-surface">{worker.fullName}</p>
                  <p className="text-xs text-on-surface-variant">
                    {SKILL_LABEL[worker.skillCategory] ?? worker.skillCategory} •{' '}
                    {formatINR(worker.hourlyRate)}/hr
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5 flex items-center gap-1">
                    <MapPin className="size-3 text-on-surface-variant/70" />
                    {worker.serviceArea}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate(`/workers/${worker.id}`)}
                >
                  Profile
                </Button>
              </div>
            </Card>
          )}

          {/* Dispute Card */}
          <Card className="border border-outline-variant/30 bg-surface-container-low p-6 flex items-start gap-4">
            <div className="p-2.5 rounded-xl bg-amber-100 text-amber-800 shrink-0">
              <AlertTriangle className="size-5" />
            </div>
            <div className="space-y-1.5 flex-1">
              <h4 className="font-semibold text-sm text-on-surface">
                Having an issue with this service?
              </h4>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                If the work does not match agreed specifications, cooperative arbitration is
                available with neutral AI dispute analysis.
              </p>
              {booking.status === 'DISPUTED' ? (
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  {knownDisputeId ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/disputes/${knownDisputeId}`)}
                    >
                      View Dispute Case #{knownDisputeId}
                    </Button>
                  ) : (
                    <span className="text-xs font-semibold text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
                      Dispute Case Active Under Platform Review
                    </span>
                  )}
                </div>
              ) : (
                booking.status !== 'CANCELLED' &&
                (booking.status === 'IN_PROGRESS' || isCustomer) && (
                  <div className="pt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setRaiseDisputeOpen(true)}
                    >
                      Raise Formal Dispute
                    </Button>
                  </div>
                )
              )}
            </div>
          </Card>
        </div>

        {/* Right Column: Escrow & Actions */}
        <div className="space-y-6">
          <Card className="border border-outline-variant/30 bg-surface-container-lowest p-6 space-y-5">
            <h3 className="font-semibold text-base text-on-surface border-b border-outline-variant/20 pb-3">
              Payment & Escrow
            </h3>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center text-on-surface-variant">
                <span>Total Amount</span>
                <span className="text-xl font-bold tracking-tight text-on-surface">
                  {formatINR(booking.totalAmount)}
                </span>
              </div>

              <div className="rounded-xl border border-customer-card-border bg-customer-canvas p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-slate-800">Escrow status</span>
                  {escrowStatus
                    ? <EscrowStatusBadge status={escrowStatus} />
                    : <Badge tone="neutral">Not reported</Badge>}
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  {escrowStatus
                    ? 'Status returned by the escrow payment service.'
                    : 'This booking response does not include payment status.'}
                </p>
                {canCreateEscrow && (
                  <Button
                    fullWidth
                    className="mt-3 bg-customer-primary text-white hover:bg-customer-primary-hover"
                    onClick={() =>
                      setConfirmModal({
                        open: true,
                        title: 'Pay Escrow?',
                        description: `Create an escrow payment of ${formatINR(booking.totalAmount)} for this booking.`,
                        confirmLabel: 'Confirm Pay Escrow',
                        variant: 'primary',
                        action: handleEscrowCreate,
                      })
                    }
                  >
                    Pay Escrow
                  </Button>
                )}
              </div>
            </div>

            {/* Allowed Action Buttons based on Backend Role & Transitions */}
            <div className="space-y-2 pt-2 border-t border-outline-variant/20">
              {/* Customer Actions */}
              {isCustomer && (
                <>
                  {booking.status === 'IN_PROGRESS' && (
                    <Button
                      fullWidth
                      size="md"
                      leftIcon={<ShieldCheck className="size-4" />}
                      onClick={() =>
                        setConfirmModal({
                          open: true,
                          title: 'Release Escrow Payment?',
                          description: `You are about to release ${formatINR(
                            booking.totalAmount,
                          )} from platform escrow to the worker. This confirms satisfaction with the service.`,
                          confirmLabel: 'Release Payment',
                          variant: 'primary',
                          action: handleEscrowRelease,
                        })
                      }
                    >
                      Release Payment
                    </Button>
                  )}

                  {(booking.status === 'PENDING' || booking.status === 'ACCEPTED') && (
                    <Button
                      fullWidth
                      variant="danger"
                      size="md"
                      onClick={() =>
                        setConfirmModal({
                          open: true,
                          title: 'Cancel Booking?',
                          description:
                            'Are you sure you want to cancel this booking? This will cancel the scheduled trade visit.',
                          confirmLabel: 'Cancel Booking',
                          variant: 'danger',
                          action: () => handleStatusTransition('CANCELLED'),
                        })
                      }
                    >
                      Cancel Booking
                    </Button>
                  )}

                  {(booking.status === 'CANCELLED' || booking.status === 'DISPUTED') && (
                    <Button
                      fullWidth
                      variant="secondary"
                      size="md"
                      leftIcon={<RotateCcw className="size-4" />}
                      onClick={() =>
                        setConfirmModal({
                          open: true,
                          title: 'Request Escrow Refund?',
                          description: `Submit a request to refund ${formatINR(
                            booking.totalAmount,
                          )} from platform escrow back to your account.`,
                          confirmLabel: 'Submit Refund',
                          variant: 'primary',
                          action: handleEscrowRefund,
                        })
                      }
                    >
                      Request Refund
                    </Button>
                  )}
                </>
              )}

              {/* Worker Actions */}
              {isWorker && (
                <>
                  {booking.status === 'PENDING' && (
                    <>
                      <Button
                        fullWidth
                        size="md"
                        onClick={() =>
                          setConfirmModal({
                            open: true,
                            title: 'Accept Booking?',
                            description: 'Confirm that you accept this job schedule and scope.',
                            confirmLabel: 'Accept Booking',
                            variant: 'primary',
                            action: () => handleStatusTransition('ACCEPTED'),
                          })
                        }
                      >
                        Accept Booking
                      </Button>
                      <Button
                        fullWidth
                        variant="secondary"
                        size="md"
                        onClick={() =>
                          setConfirmModal({
                            open: true,
                            title: 'Decline Booking?',
                            description: 'Decline this job request.',
                            confirmLabel: 'Decline',
                            variant: 'danger',
                            action: () => handleStatusTransition('CANCELLED'),
                          })
                        }
                      >
                        Decline
                      </Button>
                    </>
                  )}

                  {booking.status === 'ACCEPTED' && (
                    <Button
                      fullWidth
                      size="md"
                      onClick={() =>
                        setConfirmModal({
                          open: true,
                          title: 'Start Work on Job?',
                          description:
                            'Confirm that you have arrived and started work on this milestone.',
                          confirmLabel: 'Start Job',
                          variant: 'primary',
                          action: () => handleStatusTransition('IN_PROGRESS'),
                        })
                      }
                    >
                      Start Work (In Progress)
                    </Button>
                  )}

                  {booking.status === 'IN_PROGRESS' && (
                    <Button
                      fullWidth
                      size="md"
                      onClick={() =>
                        setConfirmModal({
                          open: true,
                          title: 'Mark Job Completed?',
                          description:
                            'Confirm that you have completed the service for customer review.',
                          confirmLabel: 'Mark Completed',
                          variant: 'primary',
                          action: () => handleStatusTransition('COMPLETED'),
                        })
                      }
                    >
                      Mark Completed
                    </Button>
                  )}
                </>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Action Confirmation Modal */}
      {confirmModal && (
        <Modal
          open={confirmModal.open}
          onClose={() => setConfirmModal(null)}
          title={confirmModal.title}
          description={confirmModal.description}
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirmModal(null)}>
                Cancel
              </Button>
              <Button
                variant={confirmModal.variant ?? 'primary'}
                loading={actionLoading}
                onClick={confirmModal.action}
              >
                {confirmModal.confirmLabel}
              </Button>
            </>
          }
        >
          {confirmModal.title === 'Pay Escrow?' && paymentError && (
            <Toast
              message={paymentError}
              variant="error"
              onDismiss={() => setPaymentError(null)}
            />
          )}
        </Modal>
      )}

      {mapEmbedUrl && coordinates && (
        <Modal
          open={mapOpen}
          onClose={() => setMapOpen(false)}
          title="Service location"
          description={coordinates.address ?? `${coordinates.latitude}, ${coordinates.longitude}`}
          size="lg"
        >
          <div className="space-y-3">
            <iframe
              title="OpenStreetMap booking location"
              src={mapEmbedUrl}
              className="h-72 w-full rounded-lg border border-customer-card-border"
              loading="lazy"
            />
            {mapUrl && (
              <a href={mapUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-customer-primary underline">
                Open in OpenStreetMap
              </a>
            )}
          </div>
        </Modal>
      )}

      {/* Raise Dispute Modal */}
      {booking && (
        <RaiseDisputeModal
          open={raiseDisputeOpen}
          onClose={() => setRaiseDisputeOpen(false)}
          bookingId={booking.id}
          onDisputeCreated={(dispute) => {
            localStorage.setItem(`fusion_dispute_${booking.id}`, String(dispute.id))
            setKnownDisputeId(dispute.id)
            setBooking((prev) => (prev ? { ...prev, status: 'DISPUTED' } : null))
            setActionSuccess(`Dispute Case #${dispute.id} was created.`)
          }}
        />
      )}
    </div>
  )
}
