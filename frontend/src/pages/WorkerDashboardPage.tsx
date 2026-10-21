import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  CheckCircle2,
  CloudOff,
  Inbox,
  Info,
  Lock,
  MapPin,
  PieChart,
  Search,
  Star,
  Wrench,
} from 'lucide-react'
import { getBooking } from '@/api/bookings'
import { getEquityDashboard } from '@/api/coop'
import { updateWorkerAvailability } from '@/api/workers'
import type {
  BookingResponse,
  BookingStatus,
  EquityDashboardResponse,
  WorkerAvailabilityStatus,
  WorkerResponse,
} from '@/api/types'
import { ApiError } from '@/api/client'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Alert } from '@/components/ui/Feedback'
import { AvailabilityBadge, BookingStatusBadge } from '@/components/ui/StatusBadge'
import { formatDateTime, formatMoney } from '@/lib/format'
import { SKILL_LABEL } from '@/lib/labels'
import { firstName, loadOwnWorker } from '@/lib/ownWorker'

const ACTIVE_JOB_STATUSES: BookingStatus[] = ['ACCEPTED', 'IN_PROGRESS']

export function WorkerDashboardPage() {
  const { session } = useAuth()
  const navigate = useNavigate()

  const [worker, setWorker] = useState<WorkerResponse | null>(null)
  const [equity, setEquity] = useState<EquityDashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [equityError, setEquityError] = useState<string | null>(null)
  const [availabilityBusy, setAvailabilityBusy] = useState(false)
  const [availabilityError, setAvailabilityError] = useState<string | null>(null)

  const [lookupId, setLookupId] = useState('')
  const [lookupError, setLookupError] = useState<string | null>(null)
  const [lookupBusy, setLookupBusy] = useState(false)
  const [lookedUp, setLookedUp] = useState<BookingResponse[]>([])

  const load = (signal?: AbortSignal) => {
    if (!session) return
    setLoading(true)
    setError(null)
    setEquityError(null)

    loadOwnWorker(session.userId, signal)
      .then((profile) => {
        if (signal?.aborted) return
        setWorker(profile)
        if (!profile) {
          setEquity(null)
          return
        }
        return getEquityDashboard(profile.id, signal)
          .then((dash) => {
            if (!signal?.aborted) setEquity(dash)
          })
          .catch((err) => {
            if (signal?.aborted) return
            setEquity(null)
            setEquityError(err instanceof ApiError ? err.message : 'Unable to load cooperative equity.')
          })
      })
      .catch((err) => {
        if (signal?.aborted) return
        setError(err instanceof ApiError ? err.message : 'Unable to load your worker profile.')
      })
      .finally(() => {
        if (!signal?.aborted) setLoading(false)
      })
  }

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [session?.userId])

  const pending = useMemo(() => lookedUp.filter((b) => b.status === 'PENDING'), [lookedUp])
  const active = useMemo(
    () => lookedUp.filter((b) => ACTIVE_JOB_STATUSES.includes(b.status)),
    [lookedUp],
  )

  const handleAvailability = async (next: boolean) => {
    if (!worker) return
    const status: WorkerAvailabilityStatus = next ? 'AVAILABLE' : 'UNAVAILABLE'
    setAvailabilityBusy(true)
    setAvailabilityError(null)
    try {
      const updated = await updateWorkerAvailability(worker.id, { availabilityStatus: status })
      setWorker(updated)
    } catch (err) {
      setAvailabilityError(err instanceof ApiError ? err.message : 'Could not update availability.')
    } finally {
      setAvailabilityBusy(false)
    }
  }

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault()
    const id = Number(lookupId.trim())
    if (!Number.isInteger(id) || id <= 0) {
      setLookupError('Enter a numeric booking id.')
      return
    }
    setLookupBusy(true)
    setLookupError(null)
    try {
      const booking = await getBooking(id)
      if (worker && booking.workerId !== worker.id) {
        setLookupError('That booking is not assigned to your worker profile.')
        return
      }
      setLookedUp((prev) => [booking, ...prev.filter((b) => b.id !== booking.id)])
      setLookupId('')
    } catch (err) {
      setLookupError(err instanceof ApiError ? err.message : 'Unable to load that booking.')
    } finally {
      setLookupBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading worker dashboard">
        <div className="h-36 rounded-2xl bg-surface-container" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-surface-container" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-56 rounded-2xl bg-surface-container" />
          <div className="lg:col-span-4 h-64 rounded-2xl bg-surface-container" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <Card className="flex flex-col items-center text-center p-10 bg-surface-container-lowest border border-error/20 rounded-2xl gap-4">
        <div className="size-14 rounded-full bg-error-container text-error flex items-center justify-center">
          <CloudOff className="size-7" aria-hidden />
        </div>
        <h1 className="text-xl font-semibold text-on-surface">Guild gateway unreachable</h1>
        <p className="text-sm text-on-surface-variant max-w-md">{error}</p>
        <Button onClick={() => load()}>Retry connection</Button>
      </Card>
    )
  }

  if (!worker) {
    return (
      <Card className="flex flex-col items-center text-center p-10 bg-surface-container-lowest rounded-2xl gap-4">
        <div className="size-16 rounded-full bg-secondary-container text-primary flex items-center justify-center">
          <Wrench className="size-8" aria-hidden />
        </div>
        <h1 className="text-xl font-semibold text-on-surface">No worker profile on file</h1>
        <p className="text-sm text-on-surface-variant max-w-md">
          Signed in as user #{session?.userId}, but GET /workers did not return a profile with that
          user id. Availability and equity endpoints need a worker profile id.
        </p>
      </Card>
    )
  }

  const dispatchOn = worker.availabilityStatus === 'AVAILABLE'
  const recentActivity = equity?.recentTransactions?.slice(0, 5) ?? []

  return (
    <div className="space-y-6">
      <section className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6 border border-outline-variant/30">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 text-secondary text-xs font-semibold uppercase tracking-wider">
            <span className="text-primary">{worker.serviceArea}</span>
            <span className="size-1.5 rounded-full bg-outline-variant" />
            <span>{worker.experienceYears} yrs experience</span>
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-on-surface">
            Welcome back, {firstName(worker.fullName)}
          </h1>
          <p className="text-sm text-secondary mt-1">
            {SKILL_LABEL[worker.skillCategory]} • Worker #{worker.id} • Bonded through the co-op
            directory
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 bg-surface-container-low p-3.5 rounded-2xl">
          <div className="flex items-center gap-3 bg-surface-container-lowest px-4 py-2.5 rounded-xl">
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={dispatchOn}
                disabled={availabilityBusy || worker.availabilityStatus === 'ON_JOB'}
                onChange={(e) => handleAvailability(e.target.checked)}
                aria-label="Available for dispatch"
              />
              <div className="w-11 h-6 bg-surface-variant rounded-full peer-checked:bg-primary-container peer-disabled:opacity-50 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full" />
            </label>
            <div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`size-2 rounded-full ${dispatchOn ? 'bg-primary animate-pulse' : 'bg-outline'}`}
                />
                <span className="text-sm font-bold text-on-surface leading-tight">
                  {worker.availabilityStatus === 'ON_JOB'
                    ? 'On a job'
                    : dispatchOn
                      ? 'Available for dispatch'
                      : 'Currently unavailable'}
                </span>
              </div>
              <p className="text-[11px] text-secondary">PUT /workers/{worker.id}/availability</p>
            </div>
          </div>
          <div className="flex items-center gap-4 px-2">
            <div>
              <p className="text-[11px] text-secondary">Base rate</p>
              <p className="text-sm font-bold text-primary">
                {formatMoney(worker.hourlyRate)}
                <span className="text-[11px] font-normal text-secondary">/hr</span>
              </p>
            </div>
            <div className="w-px h-8 bg-surface-container-highest" />
            <AvailabilityBadge status={worker.availabilityStatus} />
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate(`/workers/${worker.id}`)}>
            View public profile
          </Button>
        </div>
      </section>

      {availabilityError && (
        <Alert tone="danger" title="Availability not updated">
          {availabilityError}
        </Alert>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Listed rate"
          value={formatMoney(worker.hourlyRate)}
          hint="From your worker profile"
          icon={<Lock className="size-5" />}
        />
        <StatCard
          label="Directory rating"
          value={worker.rating.toFixed(1)}
          hint="Returned by GET /workers"
          icon={<Star className="size-5" />}
        />
        <StatCard
          label="Experience"
          value={`${worker.experienceYears}`}
          suffix="years"
          hint={worker.serviceArea}
          icon={<CalendarDays className="size-5" />}
        />
        <StatCard
          label="Co-op equity"
          value={equity ? String(equity.currentEquity) : '—'}
          hint={equityError ?? 'Units currently held'}
          icon={<PieChart className="size-5" />}
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <aside className="rounded-xl border border-outline-variant/40 bg-surface-container-high p-4 text-on-surface-variant">
            <div className="flex items-start gap-3">
              <Info className="size-4 shrink-0 mt-0.5 text-primary-container" />
              <p className="text-sm">
                <span className="font-semibold text-primary-container uppercase tracking-wide text-xs mr-1.5">
                  Bookings list not available
                </span>
                The backend exposes GET /bookings/{'{id}'} only. Pending, upcoming and completed
                counts cannot be listed. Open a job you were assigned by id — accept/decline live on
                the booking page.
              </p>
            </div>
          </aside>

          <Card className="border border-outline-variant/30 bg-surface-container-lowest p-5">
            <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <Input
                  id="worker-booking-lookup"
                  label="Open assigned booking by id"
                  placeholder="Booking id"
                  value={lookupId}
                  onChange={(e) => setLookupId(e.target.value)}
                />
              </div>
              <div className="sm:self-end">
                <Button type="submit" loading={lookupBusy} leftIcon={<Search className="size-4" />}>
                  Load booking
                </Button>
              </div>
            </form>
            {lookupError && (
              <p className="mt-3 text-sm text-error" role="alert">
                {lookupError}
              </p>
            )}
          </Card>

          <section className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="size-3 rounded-full bg-error" />
              <h2 className="text-lg font-bold text-on-surface">Pending booking requests</h2>
            </div>
            {pending.length === 0 ? (
              <EmptyJobs
                title="No pending requests loaded"
                description="There is no worker inbox endpoint. Load a PENDING booking by id to review it here."
              />
            ) : (
              pending.map((booking) => (
                <BookingRow key={booking.id} booking={booking} />
              ))
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-2.5">
              <Wrench className="size-5 text-primary" />
              <h2 className="text-lg font-bold text-on-surface">Upcoming &amp; active jobs</h2>
            </div>
            {active.length === 0 ? (
              <EmptyJobs
                title="No active jobs loaded"
                description="ACCEPTED and IN_PROGRESS bookings appear here only after you open them by id."
              />
            ) : (
              active.map((booking) => <BookingRow key={booking.id} booking={booking} />)
            )}
          </section>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Card className="p-6 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="size-7 rounded-lg bg-primary text-on-primary flex items-center justify-center">
                  <PieChart className="size-4" />
                </div>
                <span className="text-sm font-bold text-on-surface">Cooperative equity</span>
              </div>
            </div>
            {equityError && (
              <Alert tone="warning" title="Ledger unavailable">
                {equityError}
              </Alert>
            )}
            {equity && (
              <>
                <div className="bg-surface-container-low p-4 rounded-xl">
                  <div className="text-2xl font-bold text-primary">{equity.currentEquity}</div>
                  <div className="text-[11px] uppercase tracking-wider text-secondary font-semibold">
                    Equity units held
                  </div>
                  <p className="text-xs text-on-surface-variant mt-2">
                    Earned {equity.totalEarned} · Redeemed {equity.totalRedeemed}
                  </p>
                </div>
                <Link
                  to="/worker/equity"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
                >
                  View full equity ledger →
                </Link>
              </>
            )}
          </Card>

          <Card className="p-6 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-on-surface">Service area</span>
              <MapPin className="size-4 text-secondary" />
            </div>
            <p className="text-sm text-on-surface">{worker.serviceArea}</p>
            <p className="text-xs text-secondary">
              Coverage radius, live map pins and traffic are not returned by the worker API.
            </p>
          </Card>

          <Card className="p-6 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest space-y-3">
            <span className="text-sm font-bold text-on-surface">Guild escrow settlement</span>
            <p className="text-xs text-on-surface-variant">
              There is no worker escrow list. Payments are held per booking via POST
              /payments/escrow; release and refund require a booking id.
            </p>
          </Card>

          <Card className="p-6 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest space-y-3">
            <span className="text-sm font-bold text-on-surface">Recent equity activity</span>
            {recentActivity.length === 0 ? (
              <p className="text-xs text-secondary">No equity transactions on your ledger yet.</p>
            ) : (
              <ul className="space-y-3">
                {recentActivity.map((tx) => (
                  <li key={tx.id} className="flex items-start gap-3">
                    <div className="size-7 rounded-full bg-secondary-container text-primary flex items-center justify-center shrink-0">
                      <CheckCircle2 className="size-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-on-surface truncate">{tx.description}</p>
                      <p className="text-xs text-secondary">
                        {tx.transactionType === 'EARNED' ? '+' : '−'}
                        {tx.points} pts · {formatDateTime(tx.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  hint,
  icon,
  suffix,
}: {
  label: string
  value: string
  hint: string
  icon: ReactNode
  suffix?: string
}) {
  return (
    <Card className="p-6 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <span className="text-xs font-semibold text-secondary">{label}</span>
        <div className="size-8 rounded-xl bg-secondary-container text-primary flex items-center justify-center">
          {icon}
        </div>
      </div>
      <div className="mt-4">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold tracking-tight text-on-surface">{value}</span>
          {suffix && <span className="text-sm font-semibold text-secondary">{suffix}</span>}
        </div>
        <p className="text-[11px] text-secondary mt-1.5">{hint}</p>
      </div>
    </Card>
  )
}

function EmptyJobs({ title, description }: { title: string; description: string }) {
  return (
    <Card className="p-10 rounded-2xl border border-dashed border-outline-variant bg-surface-container-lowest text-center space-y-2">
      <div className="mx-auto size-12 rounded-full bg-secondary-container text-primary flex items-center justify-center">
        <Inbox className="size-6" />
      </div>
      <h3 className="font-semibold text-on-surface">{title}</h3>
      <p className="text-sm text-secondary max-w-md mx-auto">{description}</p>
    </Card>
  )
}

function BookingRow({ booking }: { booking: BookingResponse }) {
  return (
    <Card className="p-6 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="size-12 rounded-xl bg-secondary-container text-primary font-bold flex items-center justify-center">
            #{booking.id}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-on-surface">Booking #{booking.id}</span>
              <BookingStatusBadge status={booking.status} />
            </div>
            <p className="text-xs text-secondary mt-0.5">
              {SKILL_LABEL[booking.serviceCategory]} · scheduled {formatDateTime(booking.scheduledTime)}
            </p>
          </div>
        </div>
        <p className="text-sm font-bold text-primary">{formatMoney(booking.totalAmount)}</p>
      </div>
      <p className="text-sm text-on-surface-variant bg-surface-container-low p-4 rounded-xl whitespace-pre-wrap">
        {booking.jobDescription}
      </p>
      <div className="flex justify-end">
        <Link
          to={`/bookings/${booking.id}`}
          className="text-sm font-semibold text-primary hover:underline"
        >
          Open booking dossier →
        </Link>
      </div>
    </Card>
  )
}
