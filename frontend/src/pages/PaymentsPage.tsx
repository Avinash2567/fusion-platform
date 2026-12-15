import { useEffect, useState } from 'react'
import { FileText, Printer, Wallet } from 'lucide-react'
import { ApiError } from '@/api/client'
import { listPayments } from '@/api/payments'
import type { EscrowResponse } from '@/api/types'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { EscrowStatusBadge } from '@/components/ui/StatusBadge'
import { formatDateTime, formatINR } from '@/lib/format'

export function PaymentsPage() {
  const [payments, setPayments] = useState<EscrowResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<EscrowResponse | null>(null)

  useEffect(() => {
    let active = true
    listPayments()
      .then((result) => {
        if (active) setPayments(Array.isArray(result) ? result : [])
      })
      .catch((cause: unknown) => {
        if (!active) return
        const message = cause instanceof ApiError
          ? cause.status === 404 || cause.status === 405
            ? 'Payment history is not available from the server yet. You can still view individual booking payment status.'
            : cause.message
          : 'Unable to load payment history.'
        setError(message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-customer-primary">Customer wallet</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">Payments</h1>
        <p className="mt-2 text-slate-600">Review escrow activity and print a payment record.</p>
      </header>

      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}

      <Card className="border-customer-card-border bg-customer-canvas p-4">
        <div className="flex items-start gap-3">
          <Wallet className="mt-0.5 size-5 shrink-0 text-customer-primary" />
          <p className="text-sm text-slate-700">
            Completed payouts follow the co-op allocation: <strong>90% to the artisan</strong> and <strong>10% to the co-op</strong>.
          </p>
        </div>
      </Card>

      {loading ? (
        <div className="space-y-3" aria-label="Loading payments">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : payments.length === 0 ? (
        <EmptyState
          title="No payment history yet"
          description={error ? 'Payment records could not be loaded. Try again later or check payment status from a booking.' : 'Escrow records will appear here when payments are created.'}
          icon={<Wallet className="size-10" />}
        />
      ) : (
        <div className="space-y-3">
          {payments.map((payment) => (
            <Card key={payment.id} className="flex flex-col gap-4 border-customer-card-border p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <p className="font-semibold text-slate-900">
                  Booking #{payment.bookingId} <span className="font-normal text-slate-500">· Payment #{payment.id}</span>
                </p>
                <p className="text-sm text-slate-600">{formatDateTime(payment.transactionTimestamp)}</p>
                <EscrowStatusBadge status={payment.status} />
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <p className="text-lg font-bold text-slate-900">{formatINR(payment.amount)}</p>
                <Button variant="secondary" leftIcon={<FileText className="size-4" />} onClick={() => setSelected(payment)}>
                  Invoice
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {selected && (
        <Modal
          open
          onClose={() => setSelected(null)}
          title={`Payment record #${selected.id}`}
          description={`Booking #${selected.bookingId}`}
          footer={
            <>
              <Button variant="secondary" onClick={() => setSelected(null)}>Close</Button>
              <Button leftIcon={<Printer className="size-4" />} onClick={() => window.print()}>Print invoice</Button>
            </>
          }
        >
          <div className="invoice-print space-y-4 rounded-lg border border-customer-card-border p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-900">FUSION payment receipt</h2>
              <Badge tone="info">Escrow</Badge>
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-slate-500">Payment ID</dt><dd className="font-semibold">#{selected.id}</dd></div>
              <div><dt className="text-slate-500">Booking ID</dt><dd className="font-semibold">#{selected.bookingId}</dd></div>
              <div><dt className="text-slate-500">Amount</dt><dd className="font-semibold">{formatINR(selected.amount)}</dd></div>
              <div><dt className="text-slate-500">Status</dt><dd className="font-semibold">{selected.status.replaceAll('_', ' ')}</dd></div>
              <div className="sm:col-span-2"><dt className="text-slate-500">Transaction time</dt><dd className="font-semibold">{formatDateTime(selected.transactionTimestamp)}</dd></div>
            </dl>
          </div>
        </Modal>
      )}
    </div>
  )
}
