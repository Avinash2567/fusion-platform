import { useEffect, useMemo, useState } from 'react'
import { HeartHandshake } from 'lucide-react'
import { ApiError } from '@/api/client'
import { listAllWelfareClaims, resolveWelfareClaim, type WelfareClaim } from '@/api/welfare'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatINR, formatDateTime } from '@/lib/format'

type ClaimFilter = 'ALL' | string
type Resolution = 'APPROVED' | 'REJECTED'

export function AdminWelfarePage() {
  const [claims, setClaims] = useState<WelfareClaim[]>([])
  const [filter, setFilter] = useState<ClaimFilter>('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [selected, setSelected] = useState<{ claim: WelfareClaim; status: Resolution } | null>(null)
  const [adminNote, setAdminNote] = useState('')
  const [saving, setSaving] = useState(false)

  const loadClaims = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await listAllWelfareClaims()
      setClaims(Array.isArray(result) ? result : [])
    } catch (cause) {
      setClaims([])
      setError(cause instanceof ApiError
        ? cause.status === 404 || cause.status === 405
          ? 'The welfare claims endpoint is not available yet.'
          : cause.message
        : 'Unable to load welfare claims.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadClaims()
  }, [])

  const statuses = useMemo(() => Array.from(new Set(claims.map((claim) => claim.status))), [claims])
  const visible = filter === 'ALL' ? claims : claims.filter((claim) => claim.status === filter)

  const submitResolution = async () => {
    if (!selected || !adminNote.trim()) {
      setError('An admin note is required to resolve a claim.')
      return
    }
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const updated = await resolveWelfareClaim(selected.claim.id, { status: selected.status, adminNote: adminNote.trim() })
      setClaims((current) => current.map((claim) => claim.id === updated.id ? updated : claim))
      setSelected(null)
      setSuccess(`Claim #${updated.id} ${selected.status.toLowerCase()}.`)
      await loadClaims()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'The welfare claim could not be resolved.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-admin-accent">Member support</p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">Welfare Fund Queue</h1>
      </header>
      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}
      {success && <Toast message={success} variant="success" onDismiss={() => setSuccess(null)} />}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter welfare claims">
        <FilterButton active={filter === 'ALL'} onClick={() => setFilter('ALL')}>All</FilterButton>
        {statuses.map((status) => <FilterButton key={status} active={filter === status} onClick={() => setFilter(status)}>{status}</FilterButton>)}
      </div>
      {loading ? (
        <div className="space-y-3"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
      ) : visible.length === 0 ? (
        <EmptyState title="No welfare claims" description={error ? 'Claims could not be loaded from the service.' : 'No claims match this filter.'} icon={<HeartHandshake className="size-10" />} />
      ) : (
        <div className="space-y-3">
          {visible.map((claim) => (
            <Card key={claim.id} className="flex flex-col gap-4 border-stone-200 p-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-stone-900">Claim #{claim.id} · {claim.claimType.replaceAll('_', ' ')}</h2>
                  <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700">{claim.status}</span>
                </div>
                <p className="mt-1 text-sm tabular-nums text-stone-600">{formatINR(claim.amount)} · {formatDateTime(claim.createdAt)}</p>
                <p className="mt-3 whitespace-pre-wrap text-sm text-stone-700">{claim.description}</p>
              </div>
              {claim.status === 'PENDING' && (
                <div className="flex shrink-0 gap-2">
                  <Button size="sm" onClick={() => { setSelected({ claim, status: 'APPROVED' }); setAdminNote('') }}>Approve</Button>
                  <Button size="sm" variant="danger" onClick={() => { setSelected({ claim, status: 'REJECTED' }); setAdminNote('') }}>Reject</Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={`${selected?.status === 'APPROVED' ? 'Approve' : 'Reject'} welfare claim${selected ? ` #${selected.claim.id}` : ''}?`}
        description={selected ? `${selected.claim.claimType.replaceAll('_', ' ')} · ${formatINR(selected.claim.amount)}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
            <Button variant={selected?.status === 'REJECTED' ? 'danger' : 'primary'} loading={saving} onClick={() => void submitResolution()}>Confirm</Button>
          </>
        }
      >
        <label className="block space-y-1 text-sm font-medium text-stone-700">
          Admin note
          <textarea required maxLength={1000} rows={4} value={adminNote} onChange={(event) => setAdminNote(event.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2" />
        </label>
      </Modal>
    </div>
  )
}

function FilterButton({ active, children, onClick }: { active: boolean; children: string; onClick: () => void }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${active ? 'border-admin-primary bg-admin-primary text-white' : 'border-stone-300 bg-white text-stone-700 hover:bg-admin-canvas'}`}>{children}</button>
}
