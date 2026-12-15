import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BadgeCheck,
  BriefcaseBusiness,
  ClipboardCheck,
  CreditCard,
  MessageSquare,
  Star,
  UserRound,
  Wallet,
} from 'lucide-react'
import { listBookings } from '@/api/bookings'
import { getEquityDashboard } from '@/api/coop'
import { ApiError } from '@/api/client'
import { updateWorkerAvailability } from '@/api/workers'
import type { BookingResponse, EquityDashboardResponse, WorkerAvailabilityStatus } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { AvailabilityBadge } from '@/components/ui/StatusBadge'
import { WorkerProfileAccess, useWorkerProfile } from '@/components/worker/WorkerProfileAccess'
import { formatINR } from '@/lib/format'

const QUICK_LINKS = [
  { to: '/worker/jobs', label: 'Jobs', icon: BriefcaseBusiness },
  { to: '/worker/profile', label: 'Edit profile', icon: UserRound },
  { to: '/worker/certificates', label: 'Certificates', icon: BadgeCheck },
  { to: '/worker/reviews', label: 'Reviews', icon: Star },
  { to: '/worker/welfare', label: 'Welfare fund', icon: ClipboardCheck },
  { to: '/messages', label: 'Messages', icon: MessageSquare },
]

export function WorkerDashboardPage() {
  const { profile: worker, loading: profileLoading, lookupLoading, error: profileError, lookupById, replaceProfile } = useWorkerProfile()
  const [bookings, setBookings] = useState<BookingResponse[]>([])
  const [equity, setEquity] = useState<EquityDashboardResponse | null>(null)
  const [dataLoading, setDataLoading] = useState(false)
  const [bookingsError, setBookingsError] = useState<string | null>(null)
  const [equityError, setEquityError] = useState<string | null>(null)
  const [availabilityError, setAvailabilityError] = useState<string | null>(null)
  const [availabilityBusy, setAvailabilityBusy] = useState(false)

  useEffect(() => {
    if (!worker) {
      setBookings([])
      setEquity(null)
      setDataLoading(false)
      return
    }

    let active = true
    const controller = new AbortController()
    setDataLoading(true)
    setBookingsError(null)
    setEquityError(null)
    Promise.allSettled([
      listBookings(controller.signal),
      getEquityDashboard(worker.id, controller.signal),
    ]).then(([bookingResult, equityResult]) => {
      if (!active) return
      if (bookingResult.status === 'fulfilled') {
        setBookings(Array.isArray(bookingResult.value) ? bookingResult.value : [])
      } else {
        setBookingsError(bookingResult.reason instanceof ApiError
          ? bookingResult.reason.message
          : 'Unable to load your booking summary.')
      }
      if (equityResult.status === 'fulfilled') {
        setEquity(equityResult.value)
      } else {
        setEquity(null)
        setEquityError(equityResult.reason instanceof ApiError
          ? equityResult.reason.message
          : 'Unable to load your co-op equity summary.')
      }
    }).finally(() => {
      if (active) setDataLoading(false)
    })
    return () => {
      active = false
      controller.abort()
    }
  }, [worker?.id])

  const workerBookings = useMemo(
    () => bookings.filter((booking) => booking.workerId === worker?.id),
    [bookings, worker?.id],
  )
  const pendingCount = workerBookings.filter((booking) => booking.status === 'PENDING').length
  const activeCount = workerBookings.filter((booking) => booking.status === 'ACCEPTED' || booking.status === 'IN_PROGRESS').length
  const completedBookings = workerBookings.filter((booking) => booking.status === 'COMPLETED')
  const completedValue = completedBookings.reduce((total, booking) => total + booking.totalAmount, 0)
  const mutualShareEstimate = completedValue * 0.1

  const toggleAvailability = async () => {
    if (!worker || worker.availabilityStatus === 'ON_JOB') return
    const nextStatus: WorkerAvailabilityStatus = worker.availabilityStatus === 'AVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE'
    setAvailabilityBusy(true)
    setAvailabilityError(null)
    try {
      replaceProfile(await updateWorkerAvailability(worker.id, { availabilityStatus: nextStatus }))
    } catch (cause) {
      setAvailabilityError(cause instanceof ApiError ? cause.message : 'Availability could not be updated.')
    } finally {
      setAvailabilityBusy(false)
    }
  }

  if (profileLoading) {
    return (
      <div className="space-y-4" aria-label="Loading worker profile">
        <Skeleton className="h-28" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-28" />)}
        </div>
      </div>
    )
  }

  if (!worker) {
    return <WorkerProfileAccess loading={profileLoading} lookupLoading={lookupLoading} error={profileError} onLookup={lookupById} />
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-customer-card-border bg-customer-canvas p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-customer-primary">{worker.serviceArea}</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Welcome, {worker.fullName}</h1>
          <p className="mt-1 text-sm text-slate-600">Worker #{worker.id} · {worker.experienceYears} years experience</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <AvailabilityBadge status={worker.availabilityStatus} />
          <Button
            variant={worker.availabilityStatus === 'AVAILABLE' ? 'secondary' : 'primary'}
            loading={availabilityBusy}
            disabled={availabilityBusy || worker.availabilityStatus === 'ON_JOB'}
            onClick={toggleAvailability}
          >
            {worker.availabilityStatus === 'AVAILABLE' ? 'Go offline' : worker.availabilityStatus === 'ON_JOB' ? 'On a job' : 'Go online'}
          </Button>
          <Link to={`/workers/${worker.id}`} className="text-sm font-semibold text-customer-primary hover:underline">Public profile</Link>
        </div>
      </header>

      {availabilityError && <Toast message={availabilityError} variant="error" onDismiss={() => setAvailabilityError(null)} />}
      {bookingsError && <Toast message={bookingsError} variant="error" onDismiss={() => setBookingsError(null)} />}
      {equityError && <Toast message={equityError} variant="error" onDismiss={() => setEquityError(null)} />}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Worker performance summary">
        <MetricCard label="Incoming requests" value={dataLoading ? '…' : String(pendingCount)} detail="Pending bookings" />
        <MetricCard label="Active jobs" value={dataLoading ? '…' : String(activeCount)} detail="Accepted or in progress" />
        <MetricCard label="Completed jobs" value={dataLoading ? '…' : String(completedBookings.length)} detail="Completed bookings" />
        <MetricCard
          label="10% co-op share estimate"
          value={dataLoading ? '…' : formatINR(mutualShareEstimate)}
          detail={`Illustrative from completed booking value; ledger reports ${equity?.currentEquity ?? 0} equity points.`}
        />
      </section>

      <Card className="flex flex-col gap-4 border-customer-card-border p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Wallet className="mt-0.5 size-5 shrink-0 text-customer-primary" />
          <div>
            <h2 className="font-semibold text-slate-900">Cooperative mutual dividend</h2>
            <p className="mt-1 text-sm text-slate-600">The 10% figure above is an estimate, not a posted cash dividend. Your co-op ledger remains the source for recorded equity points.</p>
          </div>
        </div>
        <Link to="/worker/equity" className="shrink-0 text-sm font-semibold text-customer-primary hover:underline">View equity ledger</Link>
      </Card>

      {dataLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => <Skeleton key={item} className="h-24" />)}
        </div>
      ) : workerBookings.length === 0 ? (
        <EmptyState title="No jobs found" description={bookingsError ? 'The booking list is unavailable. Try again later.' : 'New booking requests will appear here when available.'} icon={<BriefcaseBusiness className="size-10" />} />
      ) : (
        <Card className="border-customer-card-border p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Recent dispatch activity</h2>
            <Link to="/worker/jobs" className="text-sm font-semibold text-customer-primary hover:underline">All jobs</Link>
          </div>
          <ul className="divide-y divide-customer-card-border">
            {workerBookings.slice(0, 5).map((booking) => (
              <li key={booking.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <Link to={`/bookings/${booking.id}`} className="font-semibold text-slate-900 hover:text-customer-primary">Booking #{booking.id}</Link>
                  <p className="text-sm text-slate-600">{booking.serviceCategory.replaceAll('_', ' ')} · {formatINR(booking.totalAmount)}</p>
                </div>
                <Link to={`/bookings/${booking.id}`} aria-label={`View booking ${booking.id}`} className="text-sm font-semibold text-customer-primary hover:underline">View tracker</Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Quick access</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_LINKS.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className="flex items-center gap-3 rounded-xl border border-customer-card-border bg-white p-4 font-medium text-slate-800 transition hover:border-customer-primary hover:bg-customer-canvas">
              <Icon className="size-5 text-customer-primary" aria-hidden="true" />
              {label}
            </Link>
          ))}
          <Link to="/worker/equity" className="flex items-center gap-3 rounded-xl border border-customer-card-border bg-white p-4 font-medium text-slate-800 transition hover:border-customer-primary hover:bg-customer-canvas">
            <CreditCard className="size-5 text-customer-primary" aria-hidden="true" />
            Cooperative equity
          </Link>
        </div>
      </section>
    </div>
  )
}

function MetricCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <Card className="border-customer-card-border p-5">
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </Card>
  )
}
