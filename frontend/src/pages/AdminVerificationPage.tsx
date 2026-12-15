import { useCallback, useEffect, useState } from 'react'
import { BadgeCheck } from 'lucide-react'
import { ApiError } from '@/api/client'
import { listPendingCertificates, verifyCertificate, type CertificateVerificationStatus, type WorkerCertificate } from '@/api/certificates'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'

export function AdminVerificationPage() {
  const [certificates, setCertificates] = useState<WorkerCertificate[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [selected, setSelected] = useState<{ certificate: WorkerCertificate; status: CertificateVerificationStatus } | null>(null)

  const loadQueue = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await listPendingCertificates()
      setCertificates(Array.isArray(result) ? result : [])
    } catch (cause) {
      setCertificates([])
      setError(cause instanceof ApiError
        ? cause.status === 404 || cause.status === 405
          ? 'The pending certificate queue is not available on the server yet.'
          : cause.message
        : 'Unable to load the verification queue.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadQueue()
  }, [loadQueue])

  const confirmAction = async () => {
    if (!selected) return
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      await verifyCertificate(selected.certificate.id, selected.status)
      setSuccess(`Certificate #${selected.certificate.id} marked ${selected.status.toLowerCase()}.`)
      setSelected(null)
      await loadQueue()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Certificate status could not be updated.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-admin-accent">Member verification</p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">Verification Queue</h1>
        <p className="mt-2 text-stone-600">Review certificate metadata and record a verification decision.</p>
      </header>

      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}
      {success && <Toast message={success} variant="success" onDismiss={() => setSuccess(null)} />}

      {loading ? (
        <div className="space-y-3" aria-label="Loading verification queue"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
      ) : certificates.length === 0 ? (
        <EmptyState
          title="No pending certificates"
          description={error ? 'The verification endpoint could not be reached. Try again when it is available.' : 'All submitted certificates have been reviewed.'}
          icon={<BadgeCheck className="size-10" />}
          action={<Button variant="secondary" onClick={() => void loadQueue()}>Refresh queue</Button>}
        />
      ) : (
        <div className="space-y-3">
          {certificates.map((certificate) => (
            <Card key={certificate.id} className="flex flex-col gap-4 border-stone-200 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-stone-900">{certificate.title}</h2>
                  <Badge tone="warning" dot>Pending</Badge>
                </div>
                <p className="mt-1 text-sm text-stone-600">Worker #{certificate.workerId} · {certificate.issuer}</p>
                <p className="mt-1 text-xs text-stone-500">Reference: {certificate.referenceCode} · Filename: {certificate.fileName}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button size="sm" onClick={() => setSelected({ certificate, status: 'VERIFIED' })}>Verify</Button>
                <Button size="sm" variant="danger" onClick={() => setSelected({ certificate, status: 'REJECTED' })}>Reject</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.status === 'VERIFIED' ? 'Verify certificate?' : 'Reject certificate?'}
        description={selected ? `${selected.certificate.title} for worker #${selected.certificate.workerId}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
            <Button variant={selected?.status === 'REJECTED' ? 'danger' : 'primary'} loading={saving} onClick={() => void confirmAction()}>
              Confirm {selected?.status === 'VERIFIED' ? 'verification' : 'rejection'}
            </Button>
          </>
        }
      >
        {error && <Toast message={error} variant="error" />}
      </Modal>
    </div>
  )
}
