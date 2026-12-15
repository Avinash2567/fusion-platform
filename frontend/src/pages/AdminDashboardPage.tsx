import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, BriefcaseBusiness, CalendarCheck, Coins, CreditCard, HeartHandshake, Scale, Settings, Sparkles, Users } from 'lucide-react'
import { getAdminOverview, type AdminOverviewResponse } from '@/api/admin'
import { ApiError } from '@/api/client'
import { listPendingCertificates, verifyCertificate, type CertificateVerificationStatus, type WorkerCertificate } from '@/api/certificates'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatINR } from '@/lib/format'

const ADMIN_SECTIONS = [
  { to: '/admin/workers', title: 'Workers roster', description: 'Review worker profiles and availability.', icon: BriefcaseBusiness },
  { to: '/admin/customers', title: 'Customers directory', description: 'Find customer accounts and bookings.', icon: Users },
  { to: '/admin/verification', title: 'Verification queue', description: 'Review submitted certificate metadata.', icon: BadgeCheck },
  { to: '/admin/services', title: 'Services catalogue', description: 'Create and manage the marketplace service catalogue.', icon: Sparkles },
  { to: '/admin/bookings', title: 'Bookings oversight', description: 'Review service bookings and their current status.', icon: CalendarCheck },
  { to: '/admin/payments', title: 'Treasury ledger', description: 'Track escrow, worker payouts, and co-op allocation.', icon: CreditCard },
  { to: '/admin/disputes', title: 'Disputes arbitrator', description: 'Review cases and record resolutions.', icon: Scale },
  { to: '/admin/welfare', title: 'Welfare fund', description: 'Review member support claims and decisions.', icon: HeartHandshake },
  { to: '/admin/analytics', title: 'Analytics', description: 'Explore bookings, workers, escrow, and open queues.', icon: Coins },
  { to: '/admin/policies', title: 'Ecosystem policies', description: 'Configure fees, timelines, and platform controls.', icon: Settings },
]

export function AdminDashboardPage() {
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null)
  const [certificates, setCertificates] = useState<WorkerCertificate[]>([])
  const [overviewLoading, setOverviewLoading] = useState(true)
  const [certificatesLoading, setCertificatesLoading] = useState(true)
  const [overviewError, setOverviewError] = useState<string | null>(null)
  const [certificatesError, setCertificatesError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [selected, setSelected] = useState<{ certificate: WorkerCertificate; status: CertificateVerificationStatus } | null>(null)
  const [saving, setSaving] = useState(false)

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true)
    setOverviewError(null)
    try {
      setOverview(await getAdminOverview())
    } catch (cause) {
      setOverview(null)
      setOverviewError(cause instanceof ApiError
        ? cause.status === 404 || cause.status === 405
          ? 'The admin overview endpoint is not available yet.'
          : cause.message
        : 'Unable to load the executive overview.')
    } finally {
      setOverviewLoading(false)
    }
  }, [])

  const loadCertificates = useCallback(async () => {
    setCertificatesLoading(true)
    setCertificatesError(null)
    try {
      const result = await listPendingCertificates()
      setCertificates(Array.isArray(result) ? result : [])
    } catch (cause) {
      setCertificates([])
      setCertificatesError(cause instanceof ApiError
        ? cause.status === 404 || cause.status === 405
          ? 'The pending certificate queue is not available yet.'
          : cause.message
        : 'Unable to load pending certificates.')
    } finally {
      setCertificatesLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadOverview()
    void loadCertificates()
  }, [loadOverview, loadCertificates])

  const confirmCertificateAction = async () => {
    if (!selected) return
    setSaving(true)
    setActionError(null)
    setSuccess(null)
    try {
      await verifyCertificate(selected.certificate.id, selected.status)
      setSelected(null)
      setSuccess(`Certificate #${selected.certificate.id} marked ${selected.status.toLowerCase()}.`)
      await Promise.all([loadCertificates(), loadOverview()])
    } catch (cause) {
      setActionError(cause instanceof ApiError ? cause.message : 'Certificate status could not be updated.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-admin-accent">Co-op administration</p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">Executive Console</h1>
        <p className="mt-2 text-stone-600">Platform operations, escrow visibility, and member verification.</p>
      </header>

      {overviewError && <Toast message={overviewError} variant="error" onDismiss={() => setOverviewError(null)} />}
      {certificatesError && <Toast message={certificatesError} variant="error" onDismiss={() => setCertificatesError(null)} />}
      {actionError && <Toast message={actionError} variant="error" onDismiss={() => setActionError(null)} />}
      {success && <Toast message={success} variant="success" onDismiss={() => setSuccess(null)} />}

      {overviewLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Loading overview">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((item) => <Skeleton key={item} className="h-28" />)}
        </div>
      ) : overview ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Executive KPIs">
            <KpiCard label="Total users" value={overview.userCount} />
            <KpiCard label="Workers" value={overview.workerCount} />
            <KpiCard label="Customers" value={overview.customerCount} />
            <KpiCard label="Bookings" value={overview.bookingCount} />
            <KpiCard label="Open disputes" value={overview.openDisputes} />
            <KpiCard label="Escrow volume" value={formatINR(overview.escrowTotal)} />
            <Card className="border-stone-200 bg-white p-5 tabular-nums">
              <p className="text-sm font-medium text-stone-600">Worker / co-op allocation</p>
              <p className="mt-2 text-sm font-bold text-stone-900">Worker · {formatINR(overview.workerShare)}</p>
              <p className="mt-1 text-sm font-bold text-admin-primary">Co-op · {formatINR(overview.coopShare)}</p>
            </Card>
            <KpiCard label="Pending welfare claims" value={overview.pendingWelfareClaims} />
            <KpiCard label="Pending certificates" value={overview.pendingCertificates} />
          </section>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {ADMIN_SECTIONS.map(({ to, title, description, icon: Icon }) => (
              <Link key={to} to={to} className="block rounded-xl focus:outline-none focus:ring-2 focus:ring-admin-accent">
                <Card className="h-full border-stone-200 p-5 transition hover:border-admin-accent hover:bg-admin-canvas">
                  <Icon className="size-6 text-admin-primary" aria-hidden="true" />
                  <h2 className="mt-3 font-semibold text-stone-900">{title}</h2>
                  <p className="mt-1 text-sm text-stone-600">{description}</p>
                </Card>
              </Link>
            ))}
          </section>
        </>
      ) : (
        <EmptyState title="Overview unavailable" description="The executive KPI endpoint could not be loaded." icon={<Scale className="size-10" />} />
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-stone-900">Quick certificate approvals</h2>
            <p className="mt-1 text-sm text-stone-600">Verify or reject submitted certificate metadata.</p>
          </div>
          <Link to="/admin/verification" className="text-sm font-semibold text-admin-primary hover:underline">Open full queue</Link>
        </div>
        {certificatesLoading ? (
          <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
        ) : certificates.length === 0 ? (
          <EmptyState title="No pending certificates" description={certificatesError ? 'The verification queue is unavailable.' : 'The pending queue is clear.'} icon={<BadgeCheck className="size-10" />} />
        ) : (
          <div className="space-y-3">
            {certificates.slice(0, 5).map((certificate) => (
              <Card key={certificate.id} className="flex flex-wrap items-center justify-between gap-4 border-stone-200 p-5">
                <div>
                  <h3 className="font-semibold text-stone-900">{certificate.title}</h3>
                  <p className="mt-1 text-sm text-stone-600">{certificate.issuer} · {certificate.fileName}</p>
                  <Badge tone="warning" className="mt-2">Pending review</Badge>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => setSelected({ certificate, status: 'VERIFIED' })}>Verify</Button>
                  <Button size="sm" variant="danger" onClick={() => setSelected({ certificate, status: 'REJECTED' })}>Reject</Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.status === 'VERIFIED' ? 'Verify certificate?' : 'Reject certificate?'}
        description={selected ? `${selected.certificate.title} · ${selected.certificate.issuer}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
            <Button variant={selected?.status === 'REJECTED' ? 'danger' : 'primary'} loading={saving} onClick={() => void confirmCertificateAction()}>
              Confirm {selected?.status === 'VERIFIED' ? 'verification' : 'rejection'}
            </Button>
          </>
        }
      >
        {actionError && <Toast message={actionError} variant="error" />}
      </Modal>
    </div>
  )
}

function KpiCard({ label, value, detail }: { label: string; value: number | string; detail?: string }) {
  return (
    <Card className="border-stone-200 bg-white p-5 tabular-nums">
      <p className="text-sm font-medium text-stone-600">{label}</p>
      <p className="mt-2 text-2xl font-bold text-admin-primary">{value}</p>
      {detail && <p className="mt-1 text-xs text-stone-500">{detail}</p>}
    </Card>
  )
}
