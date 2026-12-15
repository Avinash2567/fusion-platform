import { useEffect, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { listAllWelfareClaims, type WelfareClaim } from '@/api/welfare'
import { listDisputes } from '@/api/disputes'
import { listPayments } from '@/api/payments'
import { listWorkers } from '@/api/workers'
import { listBookings } from '@/api/bookings'
import { ApiError } from '@/api/client'
import type { BookingStatus, BookingResponse, DisputeResponse, EscrowResponse, SkillCategory, WorkerResponse } from '@/api/types'
import { SKILL_CATEGORIES } from '@/api/types'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatINR } from '@/lib/format'

const BOOKING_STATUSES: BookingStatus[] = ['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'DISPUTED']
type AnalyticsData = {
  bookings: BookingResponse[]
  workers: WorkerResponse[]
  payments: EscrowResponse[]
  disputes: DisputeResponse[]
  claims: WelfareClaim[]
}

export function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData>({ bookings: [], workers: [], payments: [], disputes: [], claims: [] })
  const [errors, setErrors] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const load = async () => {
      const results = await Promise.allSettled([
        listBookings(),
        listWorkers(),
        listPayments(),
        listDisputes(),
        listAllWelfareClaims(),
      ])
      if (!active) return
      const names = ['Bookings', 'Workers', 'Payments', 'Disputes', 'Welfare claims']
      const failures: string[] = []
      results.forEach((result, index) => {
        if (result.status === 'rejected') {
          const reason = result.reason
          const message = reason instanceof ApiError && (reason.status === 404 || reason.status === 405)
            ? 'endpoint is not available yet'
            : reason instanceof Error ? reason.message : 'could not be loaded'
          failures.push(`${names[index]}: ${message}`)
        }
      })
      setErrors(failures)
      setData({
        bookings: results[0].status === 'fulfilled' && Array.isArray(results[0].value) ? results[0].value : [],
        workers: results[1].status === 'fulfilled' && Array.isArray(results[1].value) ? results[1].value : [],
        payments: results[2].status === 'fulfilled' && Array.isArray(results[2].value) ? results[2].value : [],
        disputes: results[3].status === 'fulfilled' && Array.isArray(results[3].value) ? results[3].value : [],
        claims: results[4].status === 'fulfilled' && Array.isArray(results[4].value) ? results[4].value : [],
      })
      setLoading(false)
    }
    void load()
    return () => { active = false }
  }, [])

  const bookingsByStatus = BOOKING_STATUSES.map((status) => ({
    label: status.replace(/_/g, ' '),
    value: data.bookings.filter((booking) => booking.status === status).length,
  }))
  const workersByCategory: { label: SkillCategory; value: number }[] = SKILL_CATEGORIES.map((category) => ({
    label: category,
    value: data.workers.filter((worker) => worker.skillCategory === category).length,
  }))
  const escrowTotal = data.payments.reduce((total, payment) => total + payment.amount, 0)
  const openDisputes = data.disputes.filter((dispute) => dispute.status === 'OPEN').length
  const pendingClaims = data.claims.filter((claim) => claim.status === 'PENDING').length

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-admin-accent">Platform insights</p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">Analytics</h1>
      </header>
      {errors.map((error) => <Toast key={error} message={error} variant="error" />)}
      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
      ) : (
        <>
          <section className="grid gap-4 lg:grid-cols-2">
            <AnalyticsPanel title="Bookings by status" failed={errors.some((error) => error.startsWith('Bookings:'))} hasData={data.bookings.length > 0}>
              <BarList rows={bookingsByStatus} />
            </AnalyticsPanel>
            <AnalyticsPanel title="Worker distribution by skill" failed={errors.some((error) => error.startsWith('Workers:'))} hasData={data.workers.length > 0}>
              <BarList rows={workersByCategory} />
            </AnalyticsPanel>
            <Card className="border-stone-200 bg-white p-5">
              <h2 className="font-semibold text-stone-900">90 / 10 escrow split</h2>
              {errors.some((error) => error.startsWith('Payments:')) ? (
                <EmptyState title="Payments unavailable" description="The escrow ledger endpoint could not be loaded." icon={<BarChart3 className="size-8" />} />
              ) : data.payments.length === 0 ? (
                <EmptyState title="No payment data" description="The ledger has no recorded escrow payments." icon={<BarChart3 className="size-8" />} />
              ) : (
                <div className="mt-5 space-y-4 tabular-nums">
                  <p className="text-sm text-stone-600">Escrow volume · <strong className="text-stone-900">{formatINR(escrowTotal)}</strong></p>
                  <SplitBar worker={escrowTotal * 0.9} coop={escrowTotal * 0.1} />
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <p>Worker (90%)<strong className="mt-1 block text-admin-primary">{formatINR(escrowTotal * 0.9)}</strong></p>
                    <p>Co-op (10%)<strong className="mt-1 block text-admin-accent">{formatINR(escrowTotal * 0.1)}</strong></p>
                  </div>
                </div>
              )}
            </Card>
            <Card className="border-stone-200 bg-white p-5">
              <h2 className="font-semibold text-stone-900">Open queues</h2>
              <div className="mt-5 grid grid-cols-2 gap-4">
                <QueueCount label="Open disputes" value={openDisputes} failed={errors.some((error) => error.startsWith('Disputes:'))} />
                <QueueCount label="Pending welfare" value={pendingClaims} failed={errors.some((error) => error.startsWith('Welfare claims:'))} />
              </div>
            </Card>
          </section>
        </>
      )}
    </div>
  )
}

function AnalyticsPanel({ title, failed, hasData, children }: { title: string; failed: boolean; hasData: boolean; children: React.ReactNode }) {
  return (
    <Card className="border-stone-200 bg-white p-5">
      <h2 className="mb-4 font-semibold text-stone-900">{title}</h2>
      {failed ? <EmptyState title="Data unavailable" description="This source endpoint could not be loaded." icon={<BarChart3 className="size-8" />} /> : hasData ? children : <EmptyState title="No data yet" description="There are no records to chart." icon={<BarChart3 className="size-8" />} />}
    </Card>
  )
}

function BarList({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((row) => row.value))
  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div key={row.label} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3 text-sm">
          <span className="truncate text-stone-600">{row.label}</span>
          <div className="h-2.5 overflow-hidden rounded-full bg-stone-100">
            <div className="h-full rounded-full bg-admin-primary" style={{ width: `${(row.value / max) * 100}%` }} />
          </div>
          <span className="text-right font-semibold tabular-nums text-stone-800">{row.value}</span>
        </div>
      ))}
    </div>
  )
}

function SplitBar({ worker, coop }: { worker: number; coop: number }) {
  const total = worker + coop
  const workerWidth = total > 0 ? (worker / total) * 100 : 90
  return (
    <div className="flex h-3 overflow-hidden rounded-full bg-admin-accent/30" aria-label="90 percent worker, 10 percent co-op">
      <div className="h-full bg-admin-primary" style={{ width: `${workerWidth}%` }} />
    </div>
  )
}

function QueueCount({ label, value, failed }: { label: string; value: number; failed: boolean }) {
  return (
    <div className="rounded-lg bg-admin-canvas p-4">
      <p className="text-xs font-medium text-stone-600">{label}</p>
      <p className="mt-2 text-2xl font-bold tabular-nums text-admin-primary">{failed ? '—' : value}</p>
    </div>
  )
}
