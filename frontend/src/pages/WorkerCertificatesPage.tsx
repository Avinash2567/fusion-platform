import { useEffect, useState, type FormEvent } from 'react'
import { BadgeCheck, Plus } from 'lucide-react'
import { listWorkerCertificates, submitCertificate, type WorkerCertificate } from '@/api/certificates'
import { ApiError } from '@/api/client'
import { WorkerProfileAccess, useWorkerProfile } from '@/components/worker/WorkerProfileAccess'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatDateTime } from '@/lib/format'

interface VerificationFields {
  verificationStatus?: unknown
  verified?: unknown
}

function verificationLabel(profile: object): { label: string; tone: 'success' | 'warning' | 'neutral' } {
  const fields = profile as VerificationFields
  if (typeof fields.verificationStatus === 'string' && fields.verificationStatus.trim()) {
    const label = fields.verificationStatus.trim()
    return { label, tone: label.toLowerCase() === 'verified' ? 'success' : 'warning' }
  }
  if (typeof fields.verified === 'boolean') {
    return { label: fields.verified ? 'Verified' : 'Pending verification', tone: fields.verified ? 'success' : 'warning' }
  }
  return { label: 'Status not provided by worker API', tone: 'neutral' }
}

function certificateTone(status?: string): 'success' | 'warning' | 'neutral' {
  if (status?.toLowerCase() === 'verified' || status?.toLowerCase() === 'approved') return 'success'
  if (status?.toLowerCase() === 'pending' || status?.toLowerCase() === 'under_review') return 'warning'
  return 'neutral'
}

export function WorkerCertificatesPage() {
  const { profile, loading: profileLoading, lookupLoading, error: profileError, lookupById } = useWorkerProfile()
  const [certificates, setCertificates] = useState<WorkerCertificate[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [issuer, setIssuer] = useState('')
  const [referenceCode, setReferenceCode] = useState('')
  const [fileName, setFileName] = useState('')

  useEffect(() => {
    if (!profile) return
    let active = true
    setLoading(true)
    setError(null)
    listWorkerCertificates(profile.id)
      .then((result) => {
        if (active) setCertificates(Array.isArray(result) ? result : [])
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(cause instanceof ApiError
          ? cause.status === 404 || cause.status === 405
            ? 'Certificate endpoints are not available yet. No certificate records were loaded.'
            : cause.message
          : 'Unable to load submitted certificates.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [profile?.id])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!profile) return
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const created = await submitCertificate({
        title: title.trim(),
        issuer: issuer.trim(),
        referenceCode: referenceCode.trim(),
        fileName: fileName.trim(),
      })
      setCertificates((current) => [created, ...current])
      setTitle('')
      setIssuer('')
      setReferenceCode('')
      setFileName('')
      setOpen(false)
      setSuccess('Certificate metadata was submitted. No file was uploaded.')
    } catch (cause) {
      setError(cause instanceof ApiError
        ? cause.status === 404 || cause.status === 405
          ? 'Certificate submission is not available on the server yet. Your metadata was not saved.'
          : cause.message
        : 'Certificate metadata could not be submitted.')
    } finally {
      setSaving(false)
    }
  }

  if (profileLoading) return <div className="space-y-3"><Skeleton className="h-20" /><Skeleton className="h-32" /></div>
  if (!profile) return <WorkerProfileAccess loading={profileLoading} lookupLoading={lookupLoading} error={profileError} onLookup={lookupById} />
  const identity = verificationLabel(profile)

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-customer-primary">Credentials</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Certificates</h1>
        </div>
        <Button leftIcon={<Plus className="size-4" />} onClick={() => setOpen(true)}>Add certificate</Button>
      </header>

      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}
      {success && <Toast message={success} variant="success" onDismiss={() => setSuccess(null)} />}

      <Card className="flex items-center gap-4 border-customer-card-border bg-customer-canvas p-5">
        <BadgeCheck className="size-8 shrink-0 text-customer-primary" />
        <div className="flex-1">
          <h2 className="font-semibold text-slate-900">Identity verification</h2>
          <p className="mt-1 text-sm text-slate-600">Your verification status is shown as returned by the worker profile API.</p>
        </div>
        <Badge tone={identity.tone} dot>{identity.label}</Badge>
      </Card>

      {loading ? (
        <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
      ) : certificates.length === 0 ? (
        <EmptyState title="No certificates submitted" description={error ? 'Certificate history could not be loaded. The list endpoint may not be live yet.' : 'Add certificate details to submit metadata for review. Attachments are not uploaded from this form.'} icon={<BadgeCheck className="size-10" />} />
      ) : (
        <div className="space-y-3">
          {certificates.map((certificate) => (
            <Card key={certificate.id} className="flex flex-wrap items-start justify-between gap-4 border-customer-card-border p-5">
              <div>
                <h2 className="font-semibold text-slate-900">{certificate.title}</h2>
                <p className="mt-1 text-sm text-slate-600">{certificate.issuer} · Ref: {certificate.referenceCode}</p>
                <p className="mt-1 text-xs text-slate-500">Filename noted: {certificate.fileName}{certificate.createdAt ? ` · Submitted ${formatDateTime(certificate.createdAt)}` : ''}</p>
              </div>
              <Badge tone={certificateTone(certificate.status)} dot>{certificate.status ?? 'Submitted'}</Badge>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Submit certificate metadata"
        description="Filename and reference details only; this form does not upload a file."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="worker-certificate-form" loading={saving}>Submit metadata</Button>
          </>
        }
      >
        <form id="worker-certificate-form" onSubmit={submit} className="space-y-4">
          <label className="block space-y-1 text-sm font-medium text-slate-700">Title<input required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} className="w-full rounded-lg border border-customer-card-border px-3 py-2" /></label>
          <label className="block space-y-1 text-sm font-medium text-slate-700">Issuer<input required maxLength={120} value={issuer} onChange={(event) => setIssuer(event.target.value)} className="w-full rounded-lg border border-customer-card-border px-3 py-2" /></label>
          <label className="block space-y-1 text-sm font-medium text-slate-700">Reference code<input required maxLength={120} value={referenceCode} onChange={(event) => setReferenceCode(event.target.value)} className="w-full rounded-lg border border-customer-card-border px-3 py-2" /></label>
          <label className="block space-y-1 text-sm font-medium text-slate-700">Filename<input required maxLength={255} value={fileName} onChange={(event) => setFileName(event.target.value)} placeholder="certificate.pdf" className="w-full rounded-lg border border-customer-card-border px-3 py-2" /></label>
        </form>
      </Modal>
    </div>
  )
}
