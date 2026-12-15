import { useEffect, useMemo, useState } from 'react'
import { Search, Users } from 'lucide-react'
import { getAdminOverview, type AdminWorkerSummary } from '@/api/admin'
import { ApiError } from '@/api/client'
import { listWorkers } from '@/api/workers'
import type { WorkerResponse } from '@/api/types'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { AvailabilityBadge } from '@/components/ui/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatINR } from '@/lib/format'
import { SKILL_LABEL } from '@/lib/labels'

type WorkerRosterEntry = AdminWorkerSummary | WorkerResponse

function hasPublicProfile(worker: WorkerRosterEntry): worker is WorkerResponse {
  return 'hourlyRate' in worker
}

export function AdminWorkersPage() {
  const [workers, setWorkers] = useState<WorkerRosterEntry[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const overview = await getAdminOverview()
        if (active) setWorkers(Array.isArray(overview.workers) ? overview.workers : [])
      } catch (cause) {
        if (cause instanceof ApiError && (cause.status === 404 || cause.status === 405)) {
          try {
            const result = await listWorkers()
            if (active) setWorkers(Array.isArray(result) ? result : [])
          } catch (fallbackCause) {
            if (active) setError(fallbackCause instanceof ApiError ? fallbackCause.message : 'Unable to load the worker roster.')
          }
        } else if (active) {
          setError(cause instanceof ApiError ? cause.message : 'Unable to load the worker roster.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return workers
    return workers.filter((worker) => [
      worker.fullName,
      'email' in worker ? worker.email : '',
      hasPublicProfile(worker) ? worker.serviceArea : '',
      SKILL_LABEL[worker.skillCategory] ?? worker.skillCategory,
    ].some((value) => value.toLowerCase().includes(normalized)))
  }, [workers, query])

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-admin-accent">Directory</p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">Workers Roster</h1>
      </header>
      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}

      <label className="relative block">
        <span className="sr-only">Search workers</span>
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" aria-hidden="true" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, trade, or service area" className="w-full rounded-lg border border-stone-300 bg-white py-2.5 pl-10 pr-3" />
      </label>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-36" /><Skeleton className="h-36" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No workers found" description={error ? 'The roster could not be loaded from the available endpoints.' : 'No worker profiles match this search.'} icon={<Users className="size-10" />} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((worker) => {
            const profile = hasPublicProfile(worker) ? worker : null
            return (
              <Card key={worker.id} className="space-y-4 border-stone-200 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-stone-900">{worker.fullName}</h2>
                  <p className="text-sm text-stone-600">{'email' in worker ? worker.email : `Account #${worker.userId}`}</p>
                </div>
                <Badge tone="neutral">Verification status not included</Badge>
              </div>
              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div><p className="text-stone-500">Category</p><p className="font-medium text-stone-900">{SKILL_LABEL[worker.skillCategory] ?? worker.skillCategory}</p></div>
                <div><p className="text-stone-500">Rate</p><p className="font-medium text-stone-900">{profile ? `${formatINR(profile.hourlyRate)}/hr` : 'Not provided'}</p></div>
                <div><p className="text-stone-500">Availability</p>{profile ? <AvailabilityBadge status={profile.availabilityStatus} /> : <p className="font-medium text-stone-900">Not provided</p>}</div>
                <div><p className="text-stone-500">Experience</p><p className="font-medium text-stone-900">{profile ? `${profile.experienceYears} years` : 'Not provided'}</p></div>
                <div className="sm:col-span-2"><p className="text-stone-500">Service area</p><p className="font-medium text-stone-900">{profile?.serviceArea ?? 'Not provided'}</p></div>
              </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
