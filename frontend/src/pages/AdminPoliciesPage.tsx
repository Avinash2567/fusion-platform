import { useEffect, useState, type FormEvent } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { ApiError } from '@/api/client'
import { getAdminPolicies, updateAdminPolicies, type AdminPolicySettings } from '@/api/admin'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'

type NumericPolicyKey = Exclude<keyof AdminPolicySettings, 'workerSelfSignupEnabled' | 'aiFallbackEnabled'>

const NUMERIC_FIELDS: { key: NumericPolicyKey; label: string; min: number; max?: number; suffix?: string }[] = [
  { key: 'platformFeePercent', label: 'Platform fee', min: 0, max: 100, suffix: '%' },
  { key: 'workerPayoutPercent', label: 'Worker payout', min: 0, max: 100, suffix: '%' },
  { key: 'welfarePoolPercent', label: 'Welfare pool', min: 0, max: 100, suffix: '%' },
  { key: 'escrowAutoReleaseHours', label: 'Escrow auto-release', min: 1, suffix: 'hours' },
  { key: 'disputeWindowDays', label: 'Dispute window', min: 1, suffix: 'days' },
]

export function AdminPoliciesPage() {
  const [policies, setPolicies] = useState<AdminPolicySettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getAdminPolicies()
      .then((result) => { if (active) setPolicies(result) })
      .catch((cause: unknown) => {
        if (!active) return
        setError(cause instanceof ApiError
          ? cause.status === 404 || cause.status === 405
            ? 'The admin policies endpoint is not available yet.'
            : cause.message
          : 'Unable to load ecosystem policies.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const updateNumber = (key: NumericPolicyKey, value: number) => {
    setPolicies((current) => current ? { ...current, [key]: value } : current)
    setError(null)
    setSuccess(null)
  }

  const updateFlag = (key: 'workerSelfSignupEnabled' | 'aiFallbackEnabled', value: boolean) => {
    setPolicies((current) => current ? { ...current, [key]: value } : current)
    setError(null)
    setSuccess(null)
  }

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!policies) return
    if (policies.platformFeePercent + policies.workerPayoutPercent !== 100) {
      setError('Platform fee and worker payout percentages must add up to exactly 100%.')
      return
    }
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      setPolicies(await updateAdminPolicies(policies))
      setSuccess('Ecosystem policies saved.')
    } catch (cause) {
      setError(cause instanceof ApiError
        ? cause.status === 404 || cause.status === 405
          ? 'The policy update endpoint is not available yet.'
          : cause.message
        : 'Policy changes could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-admin-accent">Governance</p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">Ecosystem Policies</h1>
        <p className="mt-2 text-stone-600">Manage platform fee allocation, escrow timing, and feature controls.</p>
      </header>
      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}
      {success && <Toast message={success} variant="success" onDismiss={() => setSuccess(null)} />}
      {loading ? (
        <Skeleton className="h-96" />
      ) : !policies ? (
        <EmptyState title="Policies unavailable" description="Current ecosystem settings could not be loaded." icon={<SlidersHorizontal className="size-10" />} />
      ) : (
        <form onSubmit={save} className="space-y-5">
          <Card className="border-stone-200 bg-white p-5 sm:p-7">
            <h2 className="text-lg font-semibold text-stone-900">Financial and timing rules</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {NUMERIC_FIELDS.map(({ key, label, min, max, suffix }) => (
                <label key={key} className="block space-y-1.5 text-sm font-medium text-stone-700">
                  {label}
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={min}
                      max={max}
                      step="1"
                      required
                      value={policies[key]}
                      onChange={(event) => updateNumber(key, Number(event.target.value))}
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 tabular-nums"
                    />
                    {suffix && <span className="min-w-12 text-stone-500">{suffix}</span>}
                  </div>
                </label>
              ))}
            </div>
            <p className="mt-4 text-xs text-stone-500">The platform fee and worker payout must total exactly 100%.</p>
          </Card>
          <Card className="space-y-4 border-stone-200 bg-white p-5 sm:p-7">
            <h2 className="text-lg font-semibold text-stone-900">Feature controls</h2>
            <ToggleField label="Allow worker self-signup" checked={policies.workerSelfSignupEnabled} onChange={(value) => updateFlag('workerSelfSignupEnabled', value)} />
            <ToggleField label="Enable AI fallback responses" checked={policies.aiFallbackEnabled} onChange={(value) => updateFlag('aiFallbackEnabled', value)} />
          </Card>
          <div className="flex justify-end">
            <Button type="submit" loading={saving}>Save policies</Button>
          </div>
        </form>
      )}
    </div>
  )
}

function ToggleField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-stone-200 p-4">
      <span className="text-sm font-medium text-stone-800">{label}</span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-5 accent-admin-primary" />
    </label>
  )
}
