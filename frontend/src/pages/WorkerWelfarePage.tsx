import { useEffect, useState, type FormEvent } from 'react'
import { HeartHandshake, Plus } from 'lucide-react'
import { ApiError } from '@/api/client'
import { getMyWelfareClaims, submitWelfareClaim, type WelfareClaim, type WelfareClaimType } from '@/api/welfare'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatDateTime, formatINR } from '@/lib/format'

const CLAIM_TYPES: WelfareClaimType[] = ['MEDICAL', 'EMERGENCY', 'TOOL_REPAIR', 'EDUCATION']

function statusTone(status: string): 'success' | 'warning' | 'danger' | 'neutral' {
  const normalized = status.toLowerCase()
  if (['approved', 'paid', 'resolved'].includes(normalized)) return 'success'
  if (['pending', 'under_review', 'in_review'].includes(normalized)) return 'warning'
  if (['rejected', 'denied'].includes(normalized)) return 'danger'
  return 'neutral'
}

export function WorkerWelfarePage() {
  const [claims, setClaims] = useState<WelfareClaim[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [claimType, setClaimType] = useState<WelfareClaimType>('MEDICAL')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getMyWelfareClaims()
      .then((result) => {
        if (active) setClaims(Array.isArray(result) ? result : [])
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(cause instanceof ApiError
          ? cause.status === 404 || cause.status === 405
            ? 'Welfare claim history is not available on the server yet.'
            : cause.message
          : 'Unable to load welfare claims.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const requestedAmount = Number(amount)
    if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
      setError('Enter a claim amount greater than zero.')
      return
    }
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const created = await submitWelfareClaim({
        claimType,
        amount: requestedAmount,
        description: description.trim(),
      })
      setClaims((current) => [created, ...current])
      setAmount('')
      setDescription('')
      setOpen(false)
      setSuccess('Your welfare claim was submitted.')
    } catch (cause) {
      setError(cause instanceof ApiError
        ? cause.status === 404 || cause.status === 405
          ? 'Welfare claim submission is not available on the server yet. Your claim was not saved.'
          : cause.message
        : 'Your welfare claim could not be submitted.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-customer-primary">Worker support</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Mutual Welfare Fund</h1>
          <p className="mt-2 text-slate-600">View claim history or submit a new request.</p>
        </div>
        <Button leftIcon={<Plus className="size-4" />} onClick={() => setOpen(true)}>New claim</Button>
      </header>

      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}
      {success && <Toast message={success} variant="success" onDismiss={() => setSuccess(null)} />}

      {loading ? (
        <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
      ) : claims.length === 0 ? (
        <EmptyState
          title="No welfare claims"
          description={error ? 'Claim history could not be loaded. The welfare endpoints may not be live yet.' : 'Submitted claims will be listed here.'}
          icon={<HeartHandshake className="size-10" />}
          action={<Button variant="secondary" onClick={() => setOpen(true)}>Start a claim</Button>}
        />
      ) : (
        <div className="space-y-3">
          {claims.map((claim) => (
            <Card key={claim.id} className="flex flex-wrap items-start justify-between gap-4 border-customer-card-border p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-slate-900">{claim.claimType.replaceAll('_', ' ')}</h2>
                  <Badge tone={statusTone(claim.status)} dot>{claim.status.replaceAll('_', ' ')}</Badge>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{claim.description}</p>
                <p className="mt-2 text-xs text-slate-500">Claim #{claim.id} · {formatDateTime(claim.createdAt)}</p>
              </div>
              <p className="text-lg font-bold text-slate-900">{formatINR(claim.amount)}</p>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New welfare claim"
        description="Provide the claim type, requested amount, and supporting details."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="welfare-claim-form" loading={saving}>Submit claim</Button>
          </>
        }
      >
        <form id="welfare-claim-form" onSubmit={submit} className="space-y-4">
          <label className="block space-y-1 text-sm font-medium text-slate-700">
            Claim type
            <select value={claimType} onChange={(event) => setClaimType(event.target.value as WelfareClaimType)} className="w-full rounded-lg border border-customer-card-border bg-white px-3 py-2">
              {CLAIM_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll('_', ' ')}</option>)}
            </select>
          </label>
          <label className="block space-y-1 text-sm font-medium text-slate-700">
            Requested amount (INR)
            <input required type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} className="w-full rounded-lg border border-customer-card-border px-3 py-2" />
          </label>
          <label className="block space-y-1 text-sm font-medium text-slate-700">
            Details
            <textarea required maxLength={1000} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full rounded-lg border border-customer-card-border px-3 py-2" />
          </label>
        </form>
      </Modal>
    </div>
  )
}
