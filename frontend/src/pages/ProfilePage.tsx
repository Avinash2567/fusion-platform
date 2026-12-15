import { useEffect, useState, type FormEvent } from 'react'
import { ApiError } from '@/api/client'
import { fetchCurrentUser, updateMe } from '@/api/auth'
import { useAuth } from '@/auth/AuthContext'
import { ROLE_LABEL } from '@/lib/labels'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Toast } from '@/components/ui/Toast'

export function ProfilePage() {
  const { session } = useAuth()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    fetchCurrentUser()
      .then((user) => {
        if (!active) return
        setFullName(user.fullName)
        setPhone(user.phone)
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof ApiError ? cause.message : 'Account details could not be loaded.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      await updateMe({
        ...(fullName.trim() ? { fullName: fullName.trim() } : {}),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
      })
      setSuccess('Profile changes were saved.')
    } catch (cause) {
      if (cause instanceof ApiError && (cause.status === 404 || cause.status === 405)) {
        setError('Profile updates are not available on the server yet. Your changes were not saved.')
      } else {
        setError(cause instanceof ApiError ? cause.message : 'Profile changes could not be saved.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-customer-primary">Account settings</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">Profile</h1>
      </header>

      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}
      {success && <Toast message={success} variant="success" onDismiss={() => setSuccess(null)} />}

      <Card className="border-customer-card-border p-5">
        <h2 className="text-lg font-semibold text-slate-900">Signed-in account</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-slate-500">Email</dt>
            <dd className="mt-1 font-medium text-slate-900">{session?.email ?? 'Unavailable'}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Role</dt>
            <dd className="mt-1 font-medium text-slate-900">{session ? ROLE_LABEL[session.role] : 'Unavailable'}</dd>
          </div>
        </dl>
      </Card>

      <Card className="border-customer-card-border p-5">
        <h2 className="text-lg font-semibold text-slate-900">Editable profile details</h2>
        <p className="mt-1 text-sm text-slate-600">These optional fields are sent only when you provide a value.</p>
        <form onSubmit={saveProfile} className="mt-4 space-y-4">
          <label className="block space-y-1 text-sm font-medium text-slate-700">
            Full name
            <input value={fullName} onChange={(event) => setFullName(event.target.value)} maxLength={120} disabled={loading} className="w-full rounded-lg border border-customer-card-border px-3 py-2" />
          </label>
          <label className="block space-y-1 text-sm font-medium text-slate-700">
            Phone
            <input value={phone} onChange={(event) => setPhone(event.target.value)} type="tel" maxLength={30} disabled={loading} className="w-full rounded-lg border border-customer-card-border px-3 py-2" />
          </label>
          <Button type="submit" loading={saving} disabled={saving || loading || (!fullName.trim() && !phone.trim())}>Save changes</Button>
        </form>
      </Card>
    </div>
  )
}
