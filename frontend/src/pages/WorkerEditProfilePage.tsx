import { useEffect, useState, type FormEvent } from 'react'
import { ApiError } from '@/api/client'
import { updateWorkerProfile } from '@/api/workers'
import type { SkillCategory } from '@/api/types'
import { SKILL_CATEGORIES } from '@/api/types'
import { WorkerProfileAccess, useWorkerProfile } from '@/components/worker/WorkerProfileAccess'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatINR } from '@/lib/format'
import { SKILL_LABEL } from '@/lib/labels'

interface VerificationFields {
  verificationStatus?: unknown
  verified?: unknown
}

function verificationBadge(profile: object) {
  const fields = profile as VerificationFields
  if (typeof fields.verificationStatus === 'string' && fields.verificationStatus.trim()) {
    const status = fields.verificationStatus.trim()
    return <Badge tone={status.toLowerCase() === 'verified' ? 'success' : 'warning'} dot>{status}</Badge>
  }
  if (typeof fields.verified === 'boolean') {
    return <Badge tone={fields.verified ? 'success' : 'warning'} dot>{fields.verified ? 'Verified' : 'Pending verification'}</Badge>
  }
  return <Badge tone="neutral">Verification status unavailable</Badge>
}

export function WorkerEditProfilePage() {
  const { profile, loading, lookupLoading, error: profileError, lookupById, replaceProfile } = useWorkerProfile()
  const [skillCategory, setSkillCategory] = useState<SkillCategory>('ELECTRICIAN')
  const [hourlyRate, setHourlyRate] = useState('')
  const [experienceYears, setExperienceYears] = useState('')
  const [serviceArea, setServiceArea] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    if (!profile) return
    setSkillCategory(profile.skillCategory)
    setHourlyRate(String(profile.hourlyRate))
    setExperienceYears(String(profile.experienceYears))
    setServiceArea(profile.serviceArea)
  }, [profile])

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!profile) return
    const rate = Number(hourlyRate)
    const years = Number(experienceYears)
    if (!Number.isFinite(rate) || rate <= 0 || !Number.isInteger(years) || years < 0) {
      setError('Enter a positive hourly rate and a non-negative whole number of experience years.')
      return
    }
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const updated = await updateWorkerProfile(profile.id, {
        skillCategory,
        hourlyRate: rate,
        experienceYears: years,
        serviceArea: serviceArea.trim(),
      })
      replaceProfile(updated)
      setSuccess('Your public worker profile was updated.')
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Profile changes could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="space-y-3"><Skeleton className="h-20" /><Skeleton className="h-72" /></div>
  if (!profile) return <WorkerProfileAccess loading={loading} lookupLoading={lookupLoading} error={profileError} onLookup={lookupById} />

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-customer-primary">Public listing</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Worker profile</h1>
        </div>
        {verificationBadge(profile)}
      </header>

      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}
      {success && <Toast message={success} variant="success" onDismiss={() => setSuccess(null)} />}

      <Card className="border-customer-card-border p-5">
        <p className="text-sm text-slate-600">Current listed rate: <strong className="text-slate-900">{formatINR(profile.hourlyRate)}/hr</strong></p>
        <form onSubmit={save} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Skill category
            <select value={skillCategory} onChange={(event) => setSkillCategory(event.target.value as SkillCategory)} className="w-full rounded-lg border border-customer-card-border bg-white px-3 py-2">
              {SKILL_CATEGORIES.map((category) => <option key={category} value={category}>{SKILL_LABEL[category]}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Hourly rate (INR)
            <input required type="number" min="1" step="0.01" value={hourlyRate} onChange={(event) => setHourlyRate(event.target.value)} className="w-full rounded-lg border border-customer-card-border px-3 py-2" />
          </label>
          <label className="space-y-1 text-sm font-medium text-slate-700">
            Experience (years)
            <input required type="number" min="0" step="1" value={experienceYears} onChange={(event) => setExperienceYears(event.target.value)} className="w-full rounded-lg border border-customer-card-border px-3 py-2" />
          </label>
          <label className="space-y-1 text-sm font-medium text-slate-700 sm:col-span-2">
            Service area
            <input required maxLength={200} value={serviceArea} onChange={(event) => setServiceArea(event.target.value)} className="w-full rounded-lg border border-customer-card-border px-3 py-2" />
          </label>
          <p className="text-sm text-slate-500 sm:col-span-2">To update your account name or phone, use Profile settings.</p>
          <div className="sm:col-span-2">
            <Button type="submit" loading={saving} disabled={saving}>Save public profile</Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
