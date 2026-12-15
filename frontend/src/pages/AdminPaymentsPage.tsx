import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Wallet } from 'lucide-react'
import { ApiError } from '@/api/client'
import { listPayments } from '@/api/payments'
import type { EscrowResponse, EscrowStatus } from '@/api/types'
import { EscrowStatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatDateTime, formatINR } from '@/lib/format'

type PaymentFilter = 'ALL' | EscrowStatus
const ESCROW_STATUSES: EscrowStatus[] = ['HELD', 'RELEASED_TO_WORKER', 'REFUNDED']

export function AdminPaymentsPage() {
  const [payments, setPayments] = useState<EscrowResponse[]>([])
  const [filter, setFilter] = useState<PaymentFilter>('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    listPayments()
      .then((result) => {
        if (active) setPayments(Array.isArray(result) ? result : [])
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(cause instanceof ApiError
          ? cause.status === 404 || cause.status === 405
            ? 'The payment ledger endpoint is not available yet.'
            : cause.message
          : 'Unable to load payment records.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filtered = filter === 'ALL' ? payments : payments.filter((payment) => payment.status === filter)
  const total = payments.reduce((sum, payment) => sum + payment.amount, 0)
  const held = payments.filter((payment) => payment.status === 'HELD').reduce((sum, payment) => sum + payment.amount, 0)
  const released = payments.filter((payment) => payment.status === 'RELEASED_TO_WORKER').reduce((sum, payment) => sum + payment.amount, 0)
  const refunded = payments.filter((payment) => payment.status === 'REFUNDED').reduce((sum, payment) => sum + payment.amount, 0)

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-admin-accent">Finance</p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">Treasury Ledger</h1>
      </header>
      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Treasury totals">
        <MoneyCard label="Total listed escrow" value={total} />
        <MoneyCard label="Held" value={held} />
        <MoneyCard label="Released to workers" value={released} />
        <MoneyCard label="Refunded" value={refunded} />
      </section>
      <Card className="border-stone-200 bg-admin-canvas p-5">
        <h2 className="font-semibold text-stone-900">90% worker payout / 10% co-op pool</h2>
        <p className="mt-1 text-sm text-stone-600">Illustrative allocation of listed escrow volume; it is not a separate payment ledger entry.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <p className="font-semibold tabular-nums text-admin-primary">Worker payout · {formatINR(total * 0.9)}</p>
          <p className="font-semibold tabular-nums text-stone-700">Co-op pool · {formatINR(total * 0.1)}</p>
        </div>
      </Card>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter escrow records">
        <StatusFilterButton active={filter === 'ALL'} onClick={() => setFilter('ALL')}>All</StatusFilterButton>
        {ESCROW_STATUSES.map((status) => <StatusFilterButton key={status} active={filter === status} onClick={() => setFilter(status)}>{status.replaceAll('_', ' ')}</StatusFilterButton>)}
      </div>

      {loading ? (
        <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No payment records" description={error ? 'The treasury ledger could not be loaded.' : 'No records match this payment status.'} icon={<Wallet className="size-10" />} />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-admin-canvas text-xs uppercase tracking-wide text-stone-600">
              <tr><th className="px-4 py-3">Payment</th><th className="px-4 py-3">Booking</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Transaction time</th></tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {filtered.map((payment) => (
                <tr key={payment.id}>
                  <td className="px-4 py-4 font-semibold tabular-nums">#{payment.id}</td>
                  <td className="px-4 py-4"><Link to={`/bookings/${payment.bookingId}`} className="font-semibold text-admin-primary hover:underline">Booking #{payment.bookingId}</Link></td>
                  <td className="px-4 py-4 font-semibold tabular-nums">{formatINR(payment.amount)}</td>
                  <td className="px-4 py-4"><EscrowStatusBadge status={payment.status} /></td>
                  <td className="px-4 py-4 tabular-nums">{formatDateTime(payment.transactionTimestamp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function MoneyCard({ label, value }: { label: string; value: number }) {
  return (
    <Card className="border-stone-200 bg-white p-5 tabular-nums">
      <p className="text-sm font-medium text-stone-600">{label}</p>
      <p className="mt-2 text-xl font-bold text-admin-primary">{formatINR(value)}</p>
    </Card>
  )
}

function StatusFilterButton({ active, children, onClick }: { active: boolean; children: string; onClick: () => void }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${active ? 'border-admin-primary bg-admin-primary text-white' : 'border-stone-300 bg-white text-stone-700 hover:bg-admin-canvas'}`}>{children}</button>
}
