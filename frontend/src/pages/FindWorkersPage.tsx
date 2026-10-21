import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { listWorkers } from '@/api/workers'
import type { WorkerResponse } from '@/api/types'
import { ApiError } from '@/api/client'
import { Alert, EmptyState, PageHeader, Skeleton } from '@/components/ui/Feedback'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { AvailabilityBadge } from '@/components/ui/StatusBadge'
import { buttonClasses } from '@/components/ui/Button'
import { SKILL_LABEL } from '@/lib/labels'
import { formatMoney } from '@/lib/format'
import { Users, Star, MapPin, Clock, Briefcase, RefreshCw } from 'lucide-react'

/* ── skill icon colour map ─────────────────────────────────── */
const SKILL_BADGE_TONE = {
  ELECTRICIAN: 'warning',
  PLUMBER: 'info',
  CARPENTER: 'brand',
  CLEANING: 'success',
} as const

/* ── individual worker card ────────────────────────────────── */
function WorkerCard({ worker }: { worker: WorkerResponse }) {
  const skillTone = SKILL_BADGE_TONE[worker.skillCategory] ?? 'neutral'

  return (
    <Card className="flex flex-col gap-0 overflow-hidden transition-shadow hover:shadow-md">
      {/* header strip */}
      <div className="flex items-start gap-4 border-b border-ink-200 p-5">
        {/* avatar placeholder */}
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700 font-semibold text-sm select-none">
          {worker.fullName
            ? worker.fullName
                .split(' ')
                .slice(0, 2)
                .map((n) => n[0])
                .join('')
                .toUpperCase()
            : '?'}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-ink-900">{worker.fullName}</p>
          {worker.skillCategory && (
            <Badge tone={skillTone} className="mt-1">
              {SKILL_LABEL[worker.skillCategory] ?? worker.skillCategory}
            </Badge>
          )}
        </div>

        {worker.availabilityStatus && (
          <AvailabilityBadge status={worker.availabilityStatus} />
        )}
      </div>

      {/* detail grid */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 p-5 text-sm">
        {worker.serviceArea && (
          <div className="flex items-center gap-2 text-ink-600">
            <MapPin className="size-4 shrink-0 text-ink-400" aria-hidden />
            <span className="truncate">{worker.serviceArea}</span>
          </div>
        )}

        {worker.hourlyRate != null && (
          <div className="flex items-center gap-2 text-ink-600">
            <Clock className="size-4 shrink-0 text-ink-400" aria-hidden />
            <span>{formatMoney(worker.hourlyRate)}/hr</span>
          </div>
        )}

        {worker.rating != null && (
          <div className="flex items-center gap-2 text-ink-600">
            <Star className="size-4 shrink-0 text-amber-400 fill-amber-400" aria-hidden />
            <span>{worker.rating.toFixed(1)}</span>
          </div>
        )}

        {worker.experienceYears != null && (
          <div className="flex items-center gap-2 text-ink-600">
            <Briefcase className="size-4 shrink-0 text-ink-400" aria-hidden />
            <span>
              {worker.experienceYears} yr{worker.experienceYears !== 1 ? 's' : ''}
            </span>
          </div>
        )}
      </div>

      {/* footer action */}
      <div className="mt-auto border-t border-ink-200 bg-ink-50 px-5 py-3">
        <Link
          to={`/workers/${worker.id}`}
          className={buttonClasses({ variant: 'secondary', size: 'sm', fullWidth: true })}
        >
          View profile
        </Link>
      </div>
    </Card>
  )
}

/* ── skeleton card shown while loading ─────────────────────── */
function WorkerCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-start gap-4 border-b border-ink-200 p-5">
        <Skeleton className="size-11 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-5 w-1/3" />
        </div>
        <Skeleton className="h-5 w-20 rounded-md" />
      </div>
      <div className="grid grid-cols-2 gap-3 p-5">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <div className="border-t border-ink-200 bg-ink-50 px-5 py-3">
        <Skeleton className="h-8 w-full" />
      </div>
    </Card>
  )
}

/* ── page ──────────────────────────────────────────────────── */
export function FindWorkersPage() {
  const [workers, setWorkers] = useState<WorkerResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const abortRef = useRef<AbortController | null>(null)

  const fetchWorkers = () => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    setError(null)

    listWorkers(controller.signal)
      .then((data) => {
        setWorkers(data)
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(
          err instanceof ApiError
            ? err.message
            : 'Something went wrong while loading workers. Please try again.',
        )
      })
      .finally(() => {
        setLoading(false)
      })
  }

  useEffect(() => {
    fetchWorkers()
    return () => abortRef.current?.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <PageHeader
        title="Find workers"
        description="Browse electricians, plumbers, carpenters and cleaners in your area."
        actions={
          !loading && (
            <button
              onClick={fetchWorkers}
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
              aria-label="Refresh worker list"
            >
              <RefreshCw className="size-4" aria-hidden />
              Refresh
            </button>
          )
        }
      />

      {/* Error state */}
      {error && (
        <Alert tone="danger" title="Could not load workers" className="mb-6">
          {error}
        </Alert>
      )}

      {/* Loading skeleton grid */}
      {loading && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <WorkerCardSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && workers !== null && workers.length === 0 && (
        <EmptyState
          icon={Users}
          title="No workers found"
          description="There are no registered workers yet. Check back later or ask your co-op admin to register workers."
        />
      )}

      {/* Worker grid */}
      {!loading && workers !== null && workers.length > 0 && (
        <>
          <p className="mb-4 text-sm text-ink-500">
            {workers.length} worker{workers.length !== 1 ? 's' : ''} available
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {workers.map((worker) => (
              <WorkerCard key={worker.id} worker={worker} />
            ))}
          </div>
        </>
      )}
    </>
  )
}
