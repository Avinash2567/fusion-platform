import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  CloudOff,
  Download,
  Info,
  Landmark,
  Scale,
  Search,
  ShieldCheck,
  Sprout,
  Star,
  TrendingUp,
  Vote,
} from 'lucide-react'
import { getEquityDashboard, getEquityTransactions } from '@/api/coop'
import { listBookings } from '@/api/bookings'
import type { BookingResponse, EquityDashboardResponse, EquityTransactionResponse, EquityTransactionType } from '@/api/types'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatDate, formatINR } from '@/lib/format'
import { WorkerProfileAccess, useWorkerProfile } from '@/components/worker/WorkerProfileAccess'

type TypeFilter = 'all' | EquityTransactionType

export function WorkerEquityPage() {
  const { profile: worker, loading: profileLoading, lookupLoading, error: profileError, lookupById } = useWorkerProfile()
  const workerId = worker?.id ?? null
  const [dashboard, setDashboard] = useState<EquityDashboardResponse | null>(null)
  const [transactions, setTransactions] = useState<EquityTransactionResponse[]>([])
  const [completedBookingValue, setCompletedBookingValue] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')

  const load = (signal?: AbortSignal) => {
    if (!worker) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    Promise.allSettled([
      getEquityDashboard(worker.id, signal),
      getEquityTransactions(worker.id, signal),
      listBookings(signal),
    ]).then(([dashboardResult, transactionResult, bookingResult]) => {
      if (signal?.aborted) return
      if (dashboardResult.status === 'fulfilled') {
        setDashboard(dashboardResult.value)
      } else {
        setDashboard(null)
        setError(dashboardResult.reason instanceof ApiError ? dashboardResult.reason.message : 'Unable to load cooperative equity.')
      }
      if (transactionResult.status === 'fulfilled') {
        setTransactions([...transactionResult.value].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()))
      } else {
        setTransactions([])
        setError(transactionResult.reason instanceof ApiError ? transactionResult.reason.message : 'Unable to load the equity ledger.')
      }
      if (bookingResult.status === 'fulfilled') {
        const workerBookings = (Array.isArray(bookingResult.value) ? bookingResult.value : [])
          .filter((booking: BookingResponse) => booking.workerId === worker.id && booking.status === 'COMPLETED')
        setCompletedBookingValue(workerBookings.reduce((sum, booking) => sum + booking.totalAmount, 0))
      } else {
        setCompletedBookingValue(null)
      }
    }).finally(() => {
      if (!signal?.aborted) setLoading(false)
    })
  }

  useEffect(() => {
    if (!worker) {
      setLoading(false)
      return
    }
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [worker?.id])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.transactionType !== typeFilter) return false
      if (!q) return true
      const hay = `${tx.description} ${tx.bookingId ?? ''} ${tx.id}`.toLowerCase()
      return hay.includes(q)
    })
  }, [transactions, query, typeFilter])

  const latestEarned = useMemo(
    () => transactions.find((tx) => tx.transactionType === 'EARNED') ?? null,
    [transactions],
  )

  const exportCsv = () => {
    const rows = [
      ['id', 'date', 'type', 'bookingId', 'points', 'description'],
      ...filtered.map((tx) => [
        String(tx.id),
        tx.createdAt,
        tx.transactionType,
        tx.bookingId == null ? '' : String(tx.bookingId),
        String(tx.points),
        tx.description.replaceAll('"', '""'),
      ]),
    ]
    const csv = rows.map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fusion-equity-ledger-worker-${workerId ?? 'unknown'}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading || profileLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading equity dashboard">
        <Skeleton className="h-28" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-44" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    )
  }

  if (error) {
    return (
      <Card className="flex flex-col items-center text-center p-10 rounded-2xl gap-4">
        <div className="size-16 rounded-2xl bg-error-container text-on-error-container flex items-center justify-center">
          <CloudOff className="size-8" />
        </div>
        <h1 className="text-xl font-bold text-primary">Cooperative ledger sync unavailable</h1>
        <Toast message={error} variant="error" />
        <Button onClick={() => load()}>Retry ledger handshake</Button>
      </Card>
    )
  }

  if (!worker) return <WorkerProfileAccess loading={profileLoading} lookupLoading={lookupLoading} error={profileError} onLookup={lookupById} />

  const emptyLedger = transactions.length === 0
  const earned = dashboard?.totalEarned ?? 0
  const redeemed = dashboard?.totalRedeemed ?? 0
  const current = dashboard?.currentEquity ?? 0
  const movement = earned + redeemed
  const earnedShare = movement > 0 ? Math.round((earned / movement) * 100) : 0
  const redeemedShare = movement > 0 ? 100 - earnedShare : 0

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-fixed">
            <span className="size-2 rounded-full bg-primary-container" />
            <span className="text-[11px] font-bold">Worker #{workerId} · signed-in co-op member</span>
          </div>
        </div>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-semibold tracking-tight text-primary">
              Cooperative Equity &amp; Ownership
            </h1>
            <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">
              FUSION is worker-owned. Points below come only from GET /coop/equity-dashboard/
              {workerId} and GET /coop/equity-transactions/{workerId}. Hours, tiers, and category
              splits that the API does not return are not shown.
            </p>
          </div>
          <Button variant="secondary" disabled title="No certificate endpoint">
            Download annual certificate
          </Button>
        </div>
        <div className="p-4 rounded-2xl bg-secondary-fixed text-on-secondary-fixed flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Landmark className="size-6 text-primary shrink-0" />
            <p className="text-sm">
              <strong>Cooperative ledger protection:</strong> Equity units represent patronage
              allocation recorded by the backend, not public securities.
            </p>
          </div>
        </div>
        <Card className="flex flex-col gap-3 border-customer-card-border bg-customer-canvas p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone="brand" dot>10% co-op share</Badge>
              <h2 className="font-semibold text-slate-900">Mutual dividend illustration</h2>
            </div>
            <p className="mt-1 text-sm text-slate-600">Estimate based on completed booking totals; the equity API records points, not cash dividends.</p>
          </div>
          <p className="text-xl font-bold text-customer-primary">
            {completedBookingValue === null ? 'Unavailable' : formatINR(completedBookingValue * 0.1)}
          </p>
        </Card>
      </header>

      {emptyLedger ? (
        <Card className="flex flex-col items-center text-center p-10 rounded-2xl">
          <div className="size-16 rounded-2xl bg-secondary-container text-primary flex items-center justify-center mb-4">
            <Sprout className="size-9" />
          </div>
          <h2 className="text-xl font-bold text-primary">
            Welcome to the cooperative, {worker.fullName.split(/\s+/)[0]}
          </h2>
          <p className="text-sm text-on-surface-variant max-w-lg mt-2">
            Your ledger currently has 0 recorded transactions. Current equity is {current}. Points
            appear here after the co-op posts EARNED or REDEEMED entries for worker #{workerId}.
          </p>
          <Link
            to="/worker/dashboard"
            className="mt-6 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold"
          >
            Back to dashboard
          </Link>
        </Card>
      ) : (
        <>
          <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <MetricCard
              label="Total co-op equity points"
              value={String(current)}
              unit="pts"
              icon={<Star className="size-6" />}
              iconClass="bg-secondary-container text-primary"
              detail={`Earned ${earned} minus redeemed ${redeemed}`}
            />
            <MetricCard
              label="Total earned"
              value={String(earned)}
              unit="pts"
              icon={<TrendingUp className="size-6" />}
              iconClass="bg-surface-container text-secondary"
              detail={`${transactions.filter((t) => t.transactionType === 'EARNED').length} earned entries`}
            />
            <MetricCard
              label="Total redeemed"
              value={String(redeemed)}
              unit="pts"
              icon={<ShieldCheck className="size-6" />}
              iconClass="bg-primary-fixed text-on-primary-fixed"
              detail={
                latestEarned
                  ? `Latest earned ${formatDate(latestEarned.createdAt)}${latestEarned.bookingId ? ` · booking #${latestEarned.bookingId}` : ''}`
                  : 'No earned entries yet'
              }
            />
          </section>

          <Card className="p-6 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-primary">How these points moved</h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Split of earned vs redeemed totals from the dashboard DTO. The API does not classify
                labor, safety, or mentorship shares.
              </p>
            </div>
            <div className="w-full bg-surface-container h-5 rounded-full overflow-hidden flex">
              <div className="bg-primary h-full" style={{ width: `${earnedShare}%` }} title={`Earned ${earnedShare}%`} />
              <div
                className="bg-secondary h-full"
                style={{ width: `${redeemedShare}%` }}
                title={`Redeemed ${redeemedShare}%`}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-surface-container-low">
                <p className="text-sm font-bold text-primary">Earned</p>
                <p className="text-2xl font-bold text-on-surface mt-1">
                  {earned} <span className="text-xs text-secondary font-semibold">pts · {earnedShare}%</span>
                </p>
              </div>
              <div className="p-4 rounded-xl bg-surface-container-low">
                <p className="text-sm font-bold text-primary">Redeemed</p>
                <p className="text-2xl font-bold text-on-surface mt-1">
                  {redeemed} <span className="text-xs text-secondary font-semibold">pts · {redeemedShare}%</span>
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-primary">Equity allocation ledger</h2>
                <p className="text-xs text-on-surface-variant">
                  Immutable record returned by GET /coop/equity-transactions/{workerId}.
                </p>
              </div>
              <Button variant="secondary" size="sm" leftIcon={<Download className="size-4" />} onClick={exportCsv}>
                Export CSV
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-2 bg-surface-container-low rounded-xl">
              <div className="md:col-span-7">
                <Input
                  id="ledger-search"
                  label="Search"
                  placeholder="Search description or booking id"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  leftIcon={<Search className="size-4" />}
                />
              </div>
              <div className="md:col-span-5">
                <Select
                  id="ledger-type"
                  label="Activity type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
                >
                  <option value="all">All contributions</option>
                  <option value="EARNED">Earned</option>
                  <option value="REDEEMED">Redeemed</option>
                </Select>
              </div>
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                title="No matching ledger entries"
                description="Nothing matches this search and type filter."
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuery('')
                      setTypeFilter('all')
                    }}
                  >
                    Reset filters
                  </Button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[720px] text-sm">
                  <thead>
                    <tr className="bg-surface-container text-on-surface-variant text-[11px] uppercase tracking-wider">
                      <th className="py-3 px-4 rounded-l-xl">Date</th>
                      <th className="py-3 px-4">Activity type</th>
                      <th className="py-3 px-4">Reference / description</th>
                      <th className="py-3 px-4 text-right">Points</th>
                      <th className="py-3 px-4 rounded-r-xl text-center">Booking</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((tx) => (
                      <tr key={tx.id} className="hover:bg-surface-container-low">
                        <td className="py-3.5 px-4 font-semibold text-secondary">{formatDate(tx.createdAt)}</td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-fixed text-[11px] font-semibold">
                            <span className="size-1.5 rounded-full bg-primary" />
                            {tx.transactionType === 'EARNED' ? 'Earned' : 'Redeemed'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">{tx.description}</td>
                        <td className="py-3.5 px-4 text-right text-lg font-bold text-primary">
                          {tx.transactionType === 'EARNED' ? '+' : '−'}
                          {tx.points} pts
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {tx.bookingId != null ? (
                            <Link to={`/bookings/${tx.bookingId}`} className="text-primary font-semibold hover:underline">
                              #{tx.bookingId}
                            </Link>
                          ) : (
                            <span className="text-secondary">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      <section className="flex flex-col gap-4">
        <div>
          <span className="text-[11px] uppercase tracking-wider text-secondary font-bold">
            Cooperative governance framework
          </span>
          <h2 className="text-xl font-semibold text-primary tracking-tight mt-1">
            How FUSION cooperative equity works
          </h2>
          <p className="text-sm text-on-surface-variant">
            Platform rules described here are explanatory copy from the design, not additional API
            fields.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <GovCard
            icon={<Vote className="size-5" />}
            title="Democratically governed"
            body="Members vote in guild board elections. Policy changes require worker-owner majority approval."
          />
          <GovCard
            icon={<Scale className="size-5" />}
            title="Patronage-based value"
            body="Surplus is allocated from verified work recorded on this ledger, not from a secondary market."
          />
          <GovCard
            icon={<ShieldCheck className="size-5" />}
            title="Earned and redeemed"
            body="The API records EARNED and REDEEMED point movements only. Vesting or retirement cash-out is not an endpoint."
          />
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-low flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Info className="size-5 text-secondary" />
            <div>
              <p className="text-sm font-semibold text-primary">Bylaws PDF</p>
              <p className="text-xs text-secondary">No document is served by the current backend.</p>
            </div>
          </div>
          <Button variant="secondary" disabled>
            Download bylaws PDF
          </Button>
        </div>
      </section>
    </div>
  )
}

function MetricCard({
  label,
  value,
  unit,
  icon,
  iconClass,
  detail,
}: {
  label: string
  value: string
  unit: string
  icon: ReactNode
  iconClass: string
  detail: string
}) {
  return (
    <Card className="p-6 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div>
          <span className="text-[11px] uppercase tracking-wider text-secondary font-semibold">{label}</span>
          <p className="text-4xl font-bold text-primary tracking-tight mt-1">
            {value} <span className="text-lg font-semibold text-secondary">{unit}</span>
          </p>
        </div>
        <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 ${iconClass}`}>{icon}</div>
      </div>
      <p className="text-xs text-on-surface-variant">{detail}</p>
    </Card>
  )
}

function GovCard({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <Card className="p-6 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest flex flex-col gap-2.5">
      <div className="size-10 rounded-xl bg-secondary-container text-primary flex items-center justify-center">{icon}</div>
      <h3 className="font-semibold text-primary">{title}</h3>
      <p className="text-sm text-on-surface-variant leading-relaxed">{body}</p>
    </Card>
  )
}
