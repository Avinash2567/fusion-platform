import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Star,
  Wrench,
  CalendarCheck,
} from 'lucide-react'
import { getWorker } from '@/api/workers'
import { listWorkerReviews, type WorkerReview } from '@/api/reviews'
import type { WorkerResponse } from '@/api/types'
import { ApiError } from '@/api/client'
import { useAuth } from '@/auth/AuthContext'
import { AvailabilityBadge } from '@/components/ui/StatusBadge'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { Alert, PageLoader } from '@/components/ui/Feedback'
import { formatINR } from '@/lib/format'
import { SKILL_LABEL } from '@/lib/labels'

export function WorkerProfilePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { session } = useAuth()

  const [worker, setWorker] = useState<WorkerResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reviews, setReviews] = useState<WorkerReview[]>([])
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [reviewsError, setReviewsError] = useState<string | null>(null)

  useEffect(() => {
    if (!id || Number.isNaN(Number(id))) {
      setError('Invalid worker identifier specified.')
      setLoading(false)
      return
    }

    const controller = new AbortController()
    setLoading(true)
    setError(null)

    getWorker(Number(id), controller.signal)
      .then((data) => {
        setWorker(data)
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        if (err instanceof ApiError) {
          setError(err.message)
        } else {
          setError('Unable to load worker profile details. Please try again.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [id])

  useEffect(() => {
    if (!id || Number.isNaN(Number(id))) {
      setReviewsLoading(false)
      return
    }

    const controller = new AbortController()
    setReviewsLoading(true)
    setReviewsError(null)
    listWorkerReviews(Number(id), controller.signal)
      .then(setReviews)
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        setReviewsError(cause instanceof ApiError ? cause.message : 'Reviews could not be loaded.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setReviewsLoading(false)
      })
    return () => controller.abort()
  }, [id])

  if (loading) {
    return <PageLoader label="Loading worker profile" />
  }

  if (error || !worker) {
    return (
      <div className="space-y-6">
        <Link
          to="/workers"
          className="inline-flex items-center gap-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors"
        >
          <ArrowLeft className="size-4" aria-hidden /> Back to Find Workers
        </Link>
        <Alert tone="danger" title="Worker Not Found">
          {error ?? 'The requested worker profile could not be located on the platform.'}
        </Alert>
        <div>
          <Button variant="secondary" onClick={() => navigate('/workers')}>
            Return to Marketplace
          </Button>
        </div>

      </div>
    )
  }

  const isCustomer = session?.role === 'CUSTOMER'
  const isAvailable = worker.availabilityStatus === 'AVAILABLE'

  // Initials for avatar fallback
  const initials = worker.fullName
    ? worker.fullName
        .split(' ')
        .slice(0, 2)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
    : 'W'

  return (
    <div className="space-y-8">
      {/* Breadcrumb Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/workers"
          className="inline-flex items-center gap-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors"
        >
          <ArrowLeft className="size-4" aria-hidden />
          <span>Back to Find Workers</span>
        </Link>

        <span className="font-mono text-xs text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
          Worker #{worker.id}
        </span>
      </div>

      {/* Main Profile Header Card */}
      <Card className="overflow-hidden border border-outline-variant/30 bg-surface-container-lowest p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            {/* Avatar Badge */}
            <div className="relative size-20 sm:size-24 shrink-0 rounded-2xl bg-primary-container text-on-primary flex items-center justify-center font-bold text-2xl sm:text-3xl shadow-sm ring-4 ring-primary-container/10">
              {initials}
              <span
                className={`absolute -bottom-1 -right-1 size-4 rounded-full ring-2 ring-white ${
                  isAvailable ? 'bg-emerald-500' : 'bg-ink-400'
                }`}
                title={worker.availabilityStatus}
              />
            </div>

            {/* Core Info */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-bold text-2xl sm:text-3xl tracking-tight text-on-surface">
                  {worker.fullName}
                </h1>
                <AvailabilityBadge status={worker.availabilityStatus} />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <Badge tone="brand" className="font-medium text-xs">
                  <Wrench className="size-3 mr-1" aria-hidden />
                  {SKILL_LABEL[worker.skillCategory] ?? worker.skillCategory}
                </Badge>
                <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant bg-surface-container px-2.5 py-1 rounded-full font-medium">
                  <ShieldCheck className="size-3.5 text-primary-container" aria-hidden />
                  Guild Verified
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-sm text-on-surface-variant">
                {worker.rating != null && (
                  <div className="flex items-center gap-1.5 text-on-surface font-semibold">
                    <Star className="size-4 text-amber-500 fill-amber-500" aria-hidden />
                    <span>{worker.rating.toFixed(1)}</span>
                    <span className="text-xs font-normal text-on-surface-variant">Rating</span>
                  </div>
                )}

                {worker.serviceArea && (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="size-4 text-on-surface-variant/70" aria-hidden />
                    <span>{worker.serviceArea}</span>
                  </div>
                )}

                {worker.experienceYears != null && (
                  <div className="flex items-center gap-1.5">
                    <Briefcase className="size-4 text-on-surface-variant/70" aria-hidden />
                    <span>{worker.experienceYears} Years Experience</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pricing and Action Box */}
          <div className="flex flex-col sm:flex-row lg:flex-col lg:items-end justify-between items-stretch gap-4 border-t lg:border-t-0 border-outline-variant/30 pt-4 lg:pt-0">
            <div className="lg:text-right">
              <span className="text-xs uppercase tracking-wider text-on-surface-variant font-medium">
                Standard Rate
              </span>
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-on-surface">
                {formatINR(worker.hourlyRate)}
                <span className="text-sm font-normal text-on-surface-variant"> / hour</span>
              </div>
              <p className="text-xs text-primary-container font-medium mt-0.5 flex items-center lg:justify-end gap-1">
                <ShieldCheck className="size-3.5" aria-hidden />
                Protected by Milestone Escrow
              </p>
            </div>

            <div className="w-full sm:w-auto lg:w-48">
              {isCustomer ? (
                isAvailable ? (
                  <Button
                    size="lg"
                    fullWidth
                    leftIcon={<CalendarCheck className="size-4" />}
                    onClick={() => navigate(`/book/${worker.id}`)}
                  >
                    Book Worker
                  </Button>
                ) : (
                  <Button size="lg" fullWidth disabled>
                    Unavailable
                  </Button>
                )
              ) : (
                <div className="rounded-lg bg-surface-container p-3 text-center text-xs text-on-surface-variant">
                  Sign in as a Customer to book this worker.
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Profile Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Trade Skill & Experience */}
          <Card className="border border-outline-variant/30 bg-surface-container-lowest p-6 space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-secondary-container text-primary-container">
                <Award className="size-5" aria-hidden />
              </div>
              <div>
                <h2 className="font-semibold text-lg text-on-surface">Specialization & Trade</h2>
                <p className="text-xs text-on-surface-variant">
                  Certified trade craft under FUSION cooperative standards
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-2 text-sm text-on-surface-variant leading-relaxed">
              <p>
                {worker.fullName} operates as an independent, verified{' '}
                <strong className="text-on-surface">
                  {SKILL_LABEL[worker.skillCategory] ?? worker.skillCategory}
                </strong>{' '}
                serving residential and commercial clients across{' '}
                <strong className="text-on-surface">{worker.serviceArea}</strong>.
              </p>
              <p>
                Backed by {worker.experienceYears} years of demonstrated hands-on experience,
                providing reliable milestone execution with transparent pricing and escrow deposit
                safety.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
              <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/20 flex items-start gap-3">
                <CheckCircle2 className="size-5 text-primary-container shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-on-surface">Verified Identity & Trade</h4>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Identity verified with cooperative background checks.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/20 flex items-start gap-3">
                <CheckCircle2 className="size-5 text-primary-container shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-on-surface">Co-op Member</h4>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Democratic cooperative member with profit-sharing stake.
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Escrow & Guarantee Details */}
          <Card className="border border-outline-variant/30 bg-surface-container-lowest p-6 space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-secondary-container text-primary-container">
                <ShieldCheck className="size-5" aria-hidden />
              </div>
              <div>
                <h2 className="font-semibold text-lg text-on-surface">FUSION Guild Protection</h2>
                <p className="text-xs text-on-surface-variant">
                  Protected milestone booking framework
                </p>
              </div>
            </div>

            <div className="space-y-3 text-sm text-on-surface-variant">
              <div className="flex items-start gap-3">
                <div className="size-6 rounded-full bg-surface-container text-primary-container flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  1
                </div>
                <div>
                  <p className="font-medium text-on-surface">Milestone Deposit in Escrow</p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Your estimated booking payment is deposited into platform escrow before work starts.
                    The worker never handles raw cash upfront.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="size-6 rounded-full bg-surface-container text-primary-container flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  2
                </div>
                <div>
                  <p className="font-medium text-on-surface">Inspection & Completion Sign-Off</p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Funds are only disbursed after you inspect the finished service and confirm
                    completion directly from your dashboard.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="size-6 rounded-full bg-surface-container text-primary-container flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  3
                </div>
                <div>
                  <p className="font-medium text-on-surface">Fair Dispute Arbitration</p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    In the rare event of disagreement, neutral cooperative administrators review
                    job logs with AI summary assistance.
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Sidebar Info Column */}
        <div className="space-y-6">
          {/* Quick Metrics */}
          <Card className="border border-outline-variant/30 bg-surface-container-lowest p-6 space-y-4">
            <h3 className="font-semibold text-base text-on-surface">Profile Overview</h3>

            <div className="space-y-3 divide-y divide-outline-variant/20 text-sm">
              <div className="flex items-center justify-between pb-2.5">
                <span className="text-on-surface-variant flex items-center gap-2">
                  <Clock className="size-4 text-on-surface-variant/70" /> Hourly Rate
                </span>
                <span className="font-semibold text-on-surface">
                  {formatINR(worker.hourlyRate)}
                </span>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="text-on-surface-variant flex items-center gap-2">
                  <Star className="size-4 text-on-surface-variant/70" /> Customer Rating
                </span>
                <span className="font-semibold text-on-surface">
                  {worker.rating != null ? `${worker.rating.toFixed(1)} / 5.0` : 'Not yet rated'}
                </span>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="text-on-surface-variant flex items-center gap-2">
                  <Briefcase className="size-4 text-on-surface-variant/70" /> Experience
                </span>
                <span className="font-semibold text-on-surface">
                  {worker.experienceYears} Years
                </span>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="text-on-surface-variant flex items-center gap-2">
                  <MapPin className="size-4 text-on-surface-variant/70" /> Primary Area
                </span>
                <span className="font-semibold text-on-surface">{worker.serviceArea}</span>
              </div>

              <div className="flex items-center justify-between pt-2.5">
                <span className="text-on-surface-variant flex items-center gap-2">
                  <CalendarCheck className="size-4 text-on-surface-variant/70" /> Status
                </span>
                <AvailabilityBadge status={worker.availabilityStatus} />
              </div>
            </div>
          </Card>

          {/* Booking Callout */}
          <Card className="border border-outline-variant/30 bg-surface-container-low p-6 space-y-4">
            <div className="flex items-center gap-2 text-primary-container">
              <CalendarCheck className="size-5" />
              <h3 className="font-semibold text-on-surface">Ready to schedule?</h3>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Book a scheduled visit with {worker.fullName}. Enter your required scope and estimated
              hours to calculate upfront escrow pricing.
            </p>

            {isCustomer ? (
              <Button
                fullWidth
                size="md"
                disabled={!isAvailable}
                onClick={() => navigate(`/book/${worker.id}`)}
              >
                {isAvailable ? 'Book This Worker' : 'Worker Unavailable'}
              </Button>
            ) : (
              <Button
                fullWidth
                variant="secondary"
                size="md"
                onClick={() => navigate('/login')}
              >
                Sign In to Book
              </Button>
            )}
          </Card>
        </div>
      </div>

      <section aria-labelledby="worker-reviews-heading" className="space-y-4">
        <div>
          <h2 id="worker-reviews-heading" className="text-xl font-semibold text-on-surface">Customer reviews</h2>
          <p className="mt-1 text-sm text-on-surface-variant">Feedback shared by customers after completed work.</p>
        </div>
        {reviewsError && <Toast message={reviewsError} variant="error" />}
        {reviewsLoading && (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        )}
        {!reviewsLoading && !reviewsError && reviews.length === 0 && (
          <EmptyState
            icon={<Star className="size-10" aria-hidden="true" />}
            title="No reviews yet"
            description="Customer feedback will appear here after this worker completes a booking."
          />
        )}
        {!reviewsLoading && !reviewsError && reviews.length > 0 && (
          <div className="grid gap-3 md:grid-cols-2">
            {reviews.map((review) => {
              const date = new Date(review.createdAt)
              const dateLabel = Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString()
              return (
                <Card key={review.id} className="border border-outline-variant/30 bg-white p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-on-surface">{review.customerName}</p>
                      {dateLabel && <p className="mt-1 text-xs text-on-surface-variant">{dateLabel}</p>}
                    </div>
                    <Badge tone="warning">
                      <Star className="mr-1 size-3.5 fill-current" aria-hidden="true" />
                      {review.rating.toFixed(1)}
                    </Badge>
                  </div>
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-on-surface-variant">{review.comment}</p>
                </Card>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
