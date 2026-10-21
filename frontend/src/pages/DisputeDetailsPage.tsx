import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Brain,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Info,
  Scale,
  Send,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { getDispute, resolveDispute } from '@/api/disputes'
import { getBooking } from '@/api/bookings'
import { getWorker } from '@/api/workers'
import { disputeSummary } from '@/api/ai'
import type {
  BookingResponse,
  DisputeResponse,
  DisputeSummaryResponse,
  WorkerResponse,
} from '@/api/types'
import { ApiError } from '@/api/client'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Alert, PageLoader } from '@/components/ui/Feedback'
import { formatDateTime, formatMoney } from '@/lib/format'
import { SKILL_LABEL } from '@/lib/labels'

export function DisputeDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { session } = useAuth()

  const [dispute, setDispute] = useState<DisputeResponse | null>(null)
  const [booking, setBooking] = useState<BookingResponse | null>(null)
  const [worker, setWorker] = useState<WorkerResponse | null>(null)
  const [aiSummary, setAiSummary] = useState<DisputeSummaryResponse | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [aiLoading, setAiLoading] = useState(false)

  // Resolution Form State for COOP_ADMIN
  const [resolutionText, setResolutionText] = useState('')
  const [adminNotesText, setAdminNotesText] = useState('')
  const [resolving, setResolving] = useState(false)
  const [resolveError, setResolveError] = useState<string | null>(null)
  const [resolveSuccess, setResolveSuccess] = useState<string | null>(null)

  const isAdmin = session?.role === 'COOP_ADMIN'

  // Fetch dispute, booking, worker, and AI summary
  useEffect(() => {
    if (!id || Number.isNaN(Number(id))) {
      setError('Invalid dispute ID provided.')
      setLoading(false)
      return
    }

    const disputeId = Number(id)
    setLoading(true)
    setError(null)

    getDispute(disputeId)
      .then((d) => {
        setDispute(d)

        // Fetch booking details
        return getBooking(d.bookingId)
          .then((b) => {
            setBooking(b)

            // Concurrently fetch worker and AI summary
            const workerPromise = getWorker(b.workerId)
              .then((w) => setWorker(w))
              .catch(() => null)

            setAiLoading(true)
            const aiPromise = disputeSummary(b.id)
              .then((summary) => setAiSummary(summary))
              .catch(() => null)
              .finally(() => setAiLoading(false))

            return Promise.all([workerPromise, aiPromise])
          })
          .catch(() => {
            // Booking fetch failed or unauthorized
          })
      })
      .catch((err) => {
        if (err instanceof ApiError) {
          setError(err.message)
        } else {
          setError('Unable to load dispute details.')
        }
      })
      .finally(() => {
        setLoading(false)
      })
  }, [id])

  // Admin submit resolution
  const handleResolveDispute = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dispute) return

    if (!resolutionText.trim()) {
      setResolveError('Please provide formal resolution details.')
      return
    }

    setResolving(true)
    setResolveError(null)

    try {
      const updated = await resolveDispute(dispute.id, {
        resolution: resolutionText.trim(),
        adminNotes: adminNotesText.trim() || undefined,
      })
      setDispute(updated)
      setResolveSuccess('Dispute has been successfully resolved.')
    } catch (err) {
      if (err instanceof ApiError) {
        setResolveError(err.message)
      } else {
        setResolveError('Failed to resolve dispute. Please try again.')
      }
    } finally {
      setResolving(false)
    }
  }

  if (loading) {
    return <PageLoader label="Loading dispute case details..." />
  }

  if (error || !dispute) {
    return (
      <div className="space-y-6">
        <Link
          to="/my-bookings"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#414944] hover:text-[#191d19] transition-colors"
        >
          <ArrowLeft className="size-4" /> Back to Bookings
        </Link>
        <Alert tone="danger" title="Dispute Case Unavailable">
          {error ?? 'The requested dispute case cannot be accessed or you do not have permission.'}
        </Alert>
        <div>
          <Button variant="secondary" onClick={() => navigate(-1)}>
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  const isResolved = dispute.status === 'RESOLVED'

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* ── Breadcrumb & Top Navigation ──────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <Link
          to={booking ? `/bookings/${booking.id}` : '/my-bookings'}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#414944] hover:text-[#191d19] transition-colors"
        >
          <ArrowLeft className="size-4" />
          <span>Back to {booking ? `Booking #${booking.id}` : 'Bookings'}</span>
        </Link>

        {booking && (
          <Link
            to={`/bookings/${booking.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#214e3d] hover:underline"
          >
            <span>View Full Booking Details</span>
            <ExternalLink className="size-3.5" />
          </Link>
        )}
      </div>

      {/* ── Case Header Banner ────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl p-6 md:p-8 shadow-xs border border-[#c0c8c2]/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-bold uppercase tracking-wider text-[#414944]">
              Arbitration Case #{dispute.id}
            </span>
            <span
              className={`px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 ${
                isResolved
                  ? 'bg-[#dae6d7] text-[#141e15] border border-[#c0c8c2]/60'
                  : 'bg-amber-100 text-amber-900 border border-amber-300'
              }`}
            >
              <span
                className={`size-2 rounded-full ${isResolved ? 'bg-[#214e3d]' : 'bg-amber-600'}`}
              />
              {dispute.status}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#191d19] tracking-tight">
            Dispute: {dispute.reason}
          </h1>
          <p className="text-xs md:text-sm text-[#414944] flex items-center gap-2">
            <Clock className="size-4 text-[#214e3d]" />
            <span>Filed on {formatDateTime(dispute.createdAt)}</span>
            {dispute.resolvedAt && (
              <>
                <span>•</span>
                <CheckCircle2 className="size-4 text-emerald-600" />
                <span>Resolved on {formatDateTime(dispute.resolvedAt)}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[#f2f5ee] px-4 py-3 rounded-xl border border-[#c0c8c2]/40 text-xs text-[#414944] shrink-0">
          <Scale className="size-5 text-[#214e3d] shrink-0" />
          <div>
            <span className="font-bold text-[#191d19] block">Guild Co-op Arbitration</span>
            <span>Independent Neutral Review</span>
          </div>
        </div>
      </div>

      {/* ── Main Details Grid ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Columns: Dispute Details, AI Breakdown, Booking Summary */}
        <div className="lg:col-span-2 space-y-6">
          {/* Dispute Statement & Complaint */}
          <Card className="border border-[#c0c8c2]/50 bg-white p-6 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#ecefe8] pb-3">
              <h2 className="text-base font-bold text-[#191d19] flex items-center gap-2">
                <FileText className="size-4 text-[#214e3d]" />
                Formal Grievance Statement
              </h2>
              <span className="text-xs font-semibold text-[#414944] bg-[#f2f5ee] px-2.5 py-1 rounded-md">
                Reason: {dispute.reason}
              </span>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#414944] block">
                Detailed Description of Issue
              </span>
              <p className="text-sm text-[#191d19] leading-relaxed p-4 rounded-xl bg-[#f2f5ee] border border-[#c0c8c2]/30 whitespace-pre-wrap">
                {dispute.description}
              </p>
            </div>
          </Card>

          {/* AI Arbitration Summary & Breakdown */}
          <Card className="border border-[#c0c8c2]/50 bg-white p-6 space-y-5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#ecefe8] pb-3">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-lg bg-[#dae6d7] text-[#214e3d] flex items-center justify-center">
                  <Brain className="size-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#191d19]">
                    AI Neutral Dispute Analysis
                  </h2>
                  <p className="text-xs text-[#414944]">
                    Synthesized overview generated to assist guild review
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold bg-[#f2f5ee] text-[#214e3d] px-2.5 py-1 rounded-full border border-[#c0c8c2]/40">
                Assistive Insights
              </span>
            </div>

            {aiLoading ? (
              <div className="py-8 flex flex-col items-center justify-center text-center gap-2">
                <Brain className="size-6 text-[#214e3d] animate-pulse" />
                <span className="text-xs text-[#414944]">
                  Generating neutral arbitration synthesis...
                </span>
              </div>
            ) : aiSummary && (aiSummary.issue || aiSummary.customerSide) ? (
              <div className="space-y-4 text-xs md:text-sm">
                {aiSummary.issue && (
                  <div className="p-3.5 rounded-xl bg-[#f2f5ee] border border-[#c0c8c2]/30">
                    <span className="font-bold text-[#191d19] block mb-1">
                      Identified Core Issue:
                    </span>
                    <p className="text-[#414944] leading-relaxed">{aiSummary.issue}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {aiSummary.customerSide && (
                    <div className="p-3.5 rounded-xl bg-[#f7faf4] border border-[#c0c8c2]/30 space-y-1">
                      <span className="font-bold text-[#191d19] block">
                        Customer Perspective:
                      </span>
                      <p className="text-[#414944] leading-relaxed">
                        {aiSummary.customerSide}
                      </p>
                    </div>
                  )}

                  {aiSummary.workerSide && (
                    <div className="p-3.5 rounded-xl bg-[#f7faf4] border border-[#c0c8c2]/30 space-y-1">
                      <span className="font-bold text-[#191d19] block">Worker Position:</span>
                      <p className="text-[#414944] leading-relaxed">{aiSummary.workerSide}</p>
                    </div>
                  )}
                </div>

                {aiSummary.unresolvedPoints && (
                  <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                    <span className="font-bold text-amber-900 block">Unresolved Points:</span>
                    <p className="text-amber-800 leading-relaxed">
                      {aiSummary.unresolvedPoints}
                    </p>
                  </div>
                )}

                {aiSummary.suggestedFactsForReview && (
                  <div className="p-3.5 rounded-xl bg-[#dae6d7]/50 border border-[#c0c8c2]/40 space-y-1">
                    <span className="font-bold text-[#141e15] block">
                      Suggested Facts for Arbitration Review:
                    </span>
                    <p className="text-[#3f4a3f] leading-relaxed">
                      {aiSummary.suggestedFactsForReview}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#f2f5ee] border border-[#c0c8c2]/30 text-xs text-[#414944] flex items-start gap-2.5">
                <Info className="size-4 text-[#214e3d] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#191d19] block">
                    AI Summary Note
                  </span>
                  <span>
                    {aiSummary?.rawSummary ||
                      'AI arbitration assistant is temporarily offline or unconfigured. Grievance proceeds directly through guild administrative officers.'}
                  </span>
                </div>
              </div>
            )}
          </Card>

          {/* Associated Booking Information */}
          {booking && (
            <Card className="border border-[#c0c8c2]/50 bg-white p-6 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between border-b border-[#ecefe8] pb-3">
                <h2 className="text-base font-bold text-[#191d19] flex items-center gap-2">
                  <Wrench className="size-4 text-[#214e3d]" />
                  Associated Job Information
                </h2>
                <Link
                  to={`/bookings/${booking.id}`}
                  className="text-xs font-semibold text-[#214e3d] hover:underline"
                >
                  Booking #{booking.id}
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#f2f5ee] border border-[#c0c8c2]/30">
                  <span className="text-[#414944] uppercase font-bold block tracking-wider">
                    Trade Category
                  </span>
                  <span className="text-sm font-semibold text-[#191d19]">
                    {SKILL_LABEL[booking.serviceCategory] ?? booking.serviceCategory}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-[#f2f5ee] border border-[#c0c8c2]/30">
                  <span className="text-[#414944] uppercase font-bold block tracking-wider">
                    Scheduled Time
                  </span>
                  <span className="text-sm font-semibold text-[#191d19]">
                    {formatDateTime(booking.scheduledTime)}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-[#f2f5ee] border border-[#c0c8c2]/30">
                  <span className="text-[#414944] uppercase font-bold block tracking-wider">
                    Total Amount
                  </span>
                  <span className="text-sm font-bold text-[#191d19]">
                    {formatMoney(booking.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#414944] block">
                  Original Job Scope
                </span>
                <p className="text-xs md:text-sm text-[#414944] p-3 rounded-xl bg-[#f2f5ee] border border-[#c0c8c2]/30 whitespace-pre-wrap">
                  {booking.jobDescription}
                </p>
              </div>
            </Card>
          )}
        </div>

        {/* Right 1 Column: Resolution Panel, Participants, Escrow Status */}
        <div className="space-y-6">
          {/* ── Formal Resolution Outcome / Form ──────────────────────── */}
          <Card className="border border-[#c0c8c2]/50 bg-white p-6 space-y-4 shadow-2xs">
            <h3 className="text-base font-bold text-[#191d19] border-b border-[#ecefe8] pb-3 flex items-center gap-2">
              <Scale className="size-4 text-[#214e3d]" />
              Arbitration Resolution
            </h3>

            {isResolved ? (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-[#dae6d7]/60 border border-[#c0c8c2]/50 space-y-2">
                  <div className="flex items-center gap-2 text-[#141e15] font-bold text-xs uppercase tracking-wider">
                    <CheckCircle2 className="size-4 text-[#214e3d]" />
                    <span>Official Resolution</span>
                  </div>
                  <p className="text-sm text-[#191d19] font-medium leading-relaxed">
                    {dispute.resolution}
                  </p>
                  {dispute.resolvedAt && (
                    <span className="text-[11px] text-[#414944] block pt-1">
                      Recorded on {formatDateTime(dispute.resolvedAt)}
                    </span>
                  )}
                </div>

                {isAdmin && dispute.adminNotes && (
                  <div className="p-3.5 rounded-xl bg-[#f2f5ee] border border-[#c0c8c2]/40 space-y-1">
                    <span className="text-xs font-bold text-[#414944] uppercase tracking-wider block">
                      Admin Internal Notes (Confidential)
                    </span>
                    <p className="text-xs text-[#191d19] whitespace-pre-wrap">
                      {dispute.adminNotes}
                    </p>
                  </div>
                )}
              </div>
            ) : isAdmin ? (
              // Admin Resolution Input Form
              <form onSubmit={handleResolveDispute} className="space-y-4">
                <p className="text-xs text-[#414944] leading-relaxed">
                  As a Co-op Administrator, enter your binding determination to resolve this
                  dispute.
                </p>

                {resolveError && (
                  <Alert tone="danger" title="Resolution Failed">
                    {resolveError}
                  </Alert>
                )}

                {resolveSuccess && (
                  <Alert tone="success" title="Success">
                    {resolveSuccess}
                  </Alert>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="resolution-text"
                    className="text-xs font-bold text-[#191d19] uppercase tracking-wider block"
                  >
                    Binding Resolution Details *
                  </label>
                  <textarea
                    id="resolution-text"
                    rows={4}
                    required
                    value={resolutionText}
                    onChange={(e) => setResolutionText(e.target.value)}
                    placeholder="e.g. Escrow will be released to customer in full due to uncompleted scope..."
                    className="w-full text-xs md:text-sm p-3 rounded-xl bg-white border border-[#c0c8c2] focus:outline-none focus:ring-2 focus:ring-[#214e3d]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-notes"
                    className="text-xs font-bold text-[#191d19] uppercase tracking-wider block"
                  >
                    Internal Admin Notes (Optional)
                  </label>
                  <textarea
                    id="admin-notes"
                    rows={2}
                    value={adminNotesText}
                    onChange={(e) => setAdminNotesText(e.target.value)}
                    placeholder="Co-op council review notes, member equity impact..."
                    className="w-full text-xs md:text-sm p-3 rounded-xl bg-white border border-[#c0c8c2] focus:outline-none focus:ring-2 focus:ring-[#214e3d]"
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  loading={resolving}
                  disabled={resolving || !resolutionText.trim()}
                >
                  <Send className="size-4 mr-2" />
                  Submit Formal Resolution
                </Button>
              </form>
            ) : (
              // Customer or Worker view while pending
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 space-y-2">
                <div className="flex items-center gap-1.5 font-bold">
                  <Clock className="size-4 text-amber-700" />
                  <span>Review Pending</span>
                </div>
                <p className="leading-relaxed">
                  Platform administrators and guild ombudsmen are currently examining the project
                  milestones and work log evidence. You will be notified once a determination is
                  rendered.
                </p>
              </div>
            )}
          </Card>

          {/* Assigned Worker / Specialist Card */}
          {worker && (
            <Card className="border border-[#c0c8c2]/50 bg-white p-5 space-y-3 shadow-2xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#414944]">
                Involved Craftsperson
              </h3>
              <div className="flex items-center gap-3">
                <div className="size-11 rounded-full bg-[#dae6d7] text-[#214e3d] flex items-center justify-center font-bold text-sm shrink-0">
                  {worker.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm text-[#191d19] truncate">{worker.fullName}</p>
                  <p className="text-xs text-[#414944]">
                    {SKILL_LABEL[worker.skillCategory] ?? worker.skillCategory}
                  </p>
                </div>
                <Link
                  to={`/workers/${worker.id}`}
                  className="text-xs font-semibold text-[#214e3d] hover:underline"
                >
                  Profile
                </Link>
              </div>
            </Card>
          )}

          {/* Guild Escrow Trust Banner */}
          <div className="p-5 rounded-2xl bg-[#dae6d7]/40 border border-[#c0c8c2]/50 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#141e15]">
              <ShieldCheck className="size-4 text-[#214e3d]" />
              <span>Funds Held in Guild Escrow</span>
            </div>
            <p className="text-xs text-[#414944] leading-relaxed">
              Disputed funds cannot be withdrawn or released until the arbitration case status is
              officially resolved by guild management.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
