import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MapPin, Search, Star, Users } from 'lucide-react'
import { listWorkers } from '@/api/workers'
import { ApiError } from '@/api/client'
import { SKILL_CATEGORIES, type SkillCategory, type WorkerAvailabilityStatus, type WorkerResponse } from '@/api/types'
import { AvailabilityBadge } from '@/components/ui/StatusBadge'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatINR } from '@/lib/format'
import { SKILL_LABEL } from '@/lib/labels'

type CategoryFilter = SkillCategory | 'ALL'
type AvailabilityFilter = WorkerAvailabilityStatus | 'ALL'

function isSkillCategory(value: string | null): value is SkillCategory {
  return value !== null && (SKILL_CATEGORIES as readonly string[]).includes(value)
}

export function FindWorkersPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [workers, setWorkers] = useState<WorkerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<CategoryFilter>(() => {
    const initial = searchParams.get('category')
    return isSkillCategory(initial) ? initial : 'ALL'
  })
  const [availability, setAvailability] = useState<AvailabilityFilter>('ALL')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    listWorkers(controller.signal)
      .then(setWorkers)
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === 'AbortError') return
        setError(cause instanceof ApiError ? cause.message : 'Workers could not be loaded.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const queryCategory = searchParams.get('category')
    setCategory(isSkillCategory(queryCategory) ? queryCategory : 'ALL')
  }, [searchParams])

  const filteredWorkers = useMemo(() => {
    const query = search.trim().toLowerCase()
    return workers.filter((worker) => {
      const matchesCategory = category === 'ALL' || worker.skillCategory === category
      const matchesAvailability = availability === 'ALL' || worker.availabilityStatus === availability
      const matchesSearch =
        !query ||
        `${worker.fullName} ${worker.serviceArea} ${SKILL_LABEL[worker.skillCategory]}`.toLowerCase().includes(query)
      return matchesCategory && matchesAvailability && matchesSearch
    })
  }, [availability, category, search, workers])

  const toast = error ? (
    <div className="fixed right-4 top-20 z-40 w-[min(24rem,calc(100vw-2rem))]">
      <Toast message={error} variant="error" />
    </div>
  ) : null

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {toast}
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-customer-primary">FUSION directory</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Find workers</h1>
        <p className="mt-2 text-sm text-slate-600">Search verified cooperative workers by skill, area, and availability.</p>
      </header>

      <Card className="grid gap-3 border border-customer-card-border bg-white p-4 md:grid-cols-[minmax(0,1fr)_14rem_14rem]">
        <label className="flex items-center gap-3 rounded-xl border border-customer-card-border px-3">
          <Search className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="sr-only">Search workers</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, skill, or service area"
            className="min-w-0 flex-1 border-0 py-2.5 text-sm outline-none"
          />
        </label>
        <label className="sr-only" htmlFor="worker-category">Category</label>
        <select
          id="worker-category"
          value={category}
          onChange={(event) => setCategory(event.target.value as CategoryFilter)}
          className="rounded-xl border border-customer-card-border bg-white px-3 py-2.5 text-sm text-slate-700"
        >
          <option value="ALL">All skills</option>
          {SKILL_CATEGORIES.map((skill) => <option key={skill} value={skill}>{SKILL_LABEL[skill]}</option>)}
        </select>
        <label className="sr-only" htmlFor="worker-availability">Availability</label>
        <select
          id="worker-availability"
          value={availability}
          onChange={(event) => setAvailability(event.target.value as AvailabilityFilter)}
          className="rounded-xl border border-customer-card-border bg-white px-3 py-2.5 text-sm text-slate-700"
        >
          <option value="ALL">Any availability</option>
          <option value="AVAILABLE">Available</option>
          <option value="ON_JOB">On a job</option>
          <option value="UNAVAILABLE">Unavailable</option>
        </select>
      </Card>

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Card key={index} className="space-y-4 border border-customer-card-border p-5">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-12 w-full" />
            </Card>
          ))}
        </div>
      )}

      {!loading && !error && filteredWorkers.length === 0 && (
        <EmptyState
          icon={<Users className="size-10" aria-hidden="true" />}
          title={workers.length === 0 ? 'No workers registered yet' : 'No workers match these filters'}
          description="Try changing the search, category, or availability filters."
        />
      )}

      {!loading && !error && filteredWorkers.length > 0 && (
        <>
          <p className="text-sm text-slate-500">{filteredWorkers.length} worker{filteredWorkers.length === 1 ? '' : 's'} found</p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredWorkers.map((worker) => (
              <Card key={worker.id} className="flex flex-col border border-customer-card-border bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold text-slate-900">{worker.fullName}</h2>
                    <p className="mt-1 text-sm text-slate-600">{SKILL_LABEL[worker.skillCategory]}</p>
                  </div>
                  <Badge tone="success">Guild verified</Badge>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <AvailabilityBadge status={worker.availabilityStatus} />
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1 text-xs text-slate-600">
                    <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                    {worker.rating.toFixed(1)}
                  </span>
                </div>
                <div className="mt-4 space-y-2 text-sm text-slate-600">
                  <p><strong className="text-slate-900">{formatINR(worker.hourlyRate)}/hr</strong></p>
                  <p>{worker.experienceYears} years of experience</p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                    {worker.serviceArea}
                  </p>
                </div>
                <div className="mt-auto flex gap-2 pt-5">
                  <Button variant="secondary" className="flex-1" onClick={() => navigate(`/workers/${worker.id}`)}>
                    View details
                  </Button>
                  <Button
                    className="flex-1 bg-customer-primary text-white hover:bg-customer-primary-hover"
                    disabled={worker.availabilityStatus !== 'AVAILABLE'}
                    onClick={() => navigate(`/book/${worker.id}`)}
                  >
                    Book Now
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
