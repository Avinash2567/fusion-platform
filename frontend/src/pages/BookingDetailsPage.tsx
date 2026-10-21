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
import { releaseEscrow, refundEscrow } from '@/api/payments'
import type { BookingResponse, BookingStatus, WorkerResponse } from '@/api/types'
import { ApiError } from '@/api/client'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { BookingStatusBadge } from '@/components/ui/StatusBadge'
import { Alert, PageLoader } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { RaiseDisputeModal } from '@/components/domain/RaiseDisputeModal'
import { formatDateTime, formatMoney } from '@/lib/format'
import { SKILL_LABEL } from '@/lib/labels'

export function BookingDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { session } = useAuth()

  const [booking, setBooking] = useState<BookingResponse | null>(null)
  const [worker, setWorker] = useState<WorkerResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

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

  const fetchBookingData = (bookingId: number, signal?: AbortSignal) => {
    setLoading(true)
    setError(null)

    getBooking(bookingId, signal)
      .then((b) => {
        setBooking(b)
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
      await releaseEscrow(booking.id)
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
      await refundEscrow(booking.id)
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
          <div className="flex items-center justify-between relative">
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
                    {formatDateTime(booking.scheduledTime)}
                  </span>
                </div>
              </div>
            </div>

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
                    {formatMoney(worker.hourlyRate)}/hr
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
                  {formatMoney(booking.totalAmount)}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-secondary-container/50 border border-outline-variant/20 space-y-1 text-xs text-on-secondary-fixed-variant">
                <div className="flex items-center gap-1.5 font-semibold text-primary-container">
                  <ShieldCheck className="size-4" />
                  <span>Escrow Protection Active</span>
                </div>
                <p>Payment is secured and held in trust until verified sign-off.</p>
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
                          description: `You are about to release ${formatMoney(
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
                          description: `Submit a request to refund ${formatMoney(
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
        />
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
