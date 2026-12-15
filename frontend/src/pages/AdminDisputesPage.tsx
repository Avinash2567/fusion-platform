import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Scale } from 'lucide-react'
import { ApiError } from '@/api/client'
import { listDisputes, resolveDispute } from '@/api/disputes'
import type { DisputeResponse, DisputeStatus } from '@/api/types'
import { DisputeStatusBadge } from '@/components/ui/StatusBadge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatDateTime } from '@/lib/format'

type DisputeFilter = 'ALL' | DisputeStatus
const DISPUTE_STATUSES: DisputeStatus[] = ['OPEN', 'RESOLVED']

export function AdminDisputesPage() {
  const [disputes, setDisputes] = useState<DisputeResponse[]>([])
  const [filter, setFilter] = useState<DisputeFilter>('ALL')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selected, setSelected] = useState<DisputeResponse | null>(null)
  const [resolution, setResolution] = useState('')
  const [adminNotes, setAdminNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadDisputes = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await listDisputes()
      setDisputes(Array.isArray(result) ? result : [])
    } catch (cause) {
      setDisputes([])
      setError(cause instanceof ApiError
        ? cause.status === 404 || cause.status === 405
          ? 'The disputes list endpoint is not available yet.'
          : cause.message
        : 'Unable to load dispute cases.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadDisputes()
  }, [])

  const visible = useMemo(
    () => filter === 'ALL' ? disputes : disputes.filter((dispute) => dispute.status === filter),
    [disputes, filter],
  )

  const openResolve = (dispute: DisputeResponse) => {
    setSelected(dispute)
    setResolution(dispute.resolution ?? '')
    setAdminNotes(dispute.adminNotes ?? '')
  }

  const submitResolution = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selected || !resolution.trim()) {
      setError('Provide a resolution before submitting.')
      return
    }
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const updated = await resolveDispute(selected.id, {
        resolution: resolution.trim(),
        adminNotes: adminNotes.trim() || undefined,
      })
      setDisputes((current) => current.map((item) => item.id === updated.id ? updated : item))
      setSelected(null)
      setSuccess(`Dispute #${updated.id} resolved.`)
      await loadDisputes()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Dispute resolution could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-admin-accent">Case management</p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">Disputes Arbitrator</h1>
      </header>
      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}
      {success && <Toast message={success} variant="success" onDismiss={() => setSuccess(null)} />}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter disputes by status">
        <FilterButton active={filter === 'ALL'} onClick={() => setFilter('ALL')}>All</FilterButton>
        {DISPUTE_STATUSES.map((status) => <FilterButton key={status} active={filter === status} onClick={() => setFilter(status)}>{status}</FilterButton>)}
      </div>

      {loading ? (
        <div className="space-y-3"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
      ) : visible.length === 0 ? (
        <EmptyState title="No dispute cases" description={error ? 'The dispute list could not be loaded.' : 'No cases match this status filter.'} icon={<Scale className="size-10" />} />
      ) : (
        <div className="space-y-3">
          {visible.map((dispute) => (
            <Card key={dispute.id} className="flex flex-col gap-4 border-stone-200 p-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-stone-900">Case #{dispute.id}: {dispute.reason}</h2>
                  <DisputeStatusBadge status={dispute.status} />
                </div>
                <p className="mt-1 text-sm text-stone-600">Booking #{dispute.bookingId} · {formatDateTime(dispute.createdAt)}</p>
                <p className="mt-3 whitespace-pre-wrap text-sm text-stone-700">{dispute.description}</p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Link to={`/disputes/${dispute.id}`} className="inline-flex items-center rounded-md px-3 py-2 text-sm font-semibold text-admin-primary hover:bg-admin-canvas">Open Case</Link>
                {dispute.status === 'OPEN' && <Button size="sm" onClick={() => openResolve(dispute)}>Resolve</Button>}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={`Resolve dispute${selected ? ` #${selected.id}` : ''}`}
        description={selected?.reason}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
            <Button type="submit" form="admin-dispute-resolution" loading={saving}>Save resolution</Button>
          </>
        }
      >
        <form id="admin-dispute-resolution" onSubmit={submitResolution} className="space-y-4">
          <label className="block space-y-1 text-sm font-medium text-stone-700">
            Resolution
            <textarea required maxLength={1000} rows={4} value={resolution} onChange={(event) => setResolution(event.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2" />
          </label>
          <label className="block space-y-1 text-sm font-medium text-stone-700">
            Admin notes (optional)
            <textarea maxLength={1000} rows={3} value={adminNotes} onChange={(event) => setAdminNotes(event.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2" />
          </label>
        </form>
      </Modal>
    </div>
  )
}

function FilterButton({ active, children, onClick }: { active: boolean; children: string; onClick: () => void }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${active ? 'border-admin-primary bg-admin-primary text-white' : 'border-stone-300 bg-white text-stone-700 hover:bg-admin-canvas'}`}>{children}</button>
}
