import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { getWorker, listWorkers } from '@/api/workers'
import { ApiError } from '@/api/client'
import type { WorkerResponse } from '@/api/types'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Toast } from '@/components/ui/Toast'

function profileEmail(profile: WorkerResponse): string | null {
  const rawEmail = (profile as WorkerResponse & { email?: unknown }).email
  return typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : null
}

export function useWorkerProfile() {
  const { session } = useAuth()
  const [profile, setProfile] = useState<WorkerResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [lookupLoading, setLookupLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    setProfile(null)
    if (!session) {
      setLoading(false)
      return () => controller.abort()
    }

    listWorkers(controller.signal)
      .then((result) => {
        if (!active) return
        const workers = Array.isArray(result) ? result : []
        const email = session.email.trim().toLowerCase()
        const matchedByEmail = workers.find((worker) => profileEmail(worker) === email)
        const ownProfile = matchedByEmail ?? workers.find((worker) => worker.userId === session.userId)
        if (ownProfile) {
          setProfile(ownProfile)
          return
        }
        setError('Your worker profile could not be matched automatically. Look it up by worker ID to continue.')
      })
      .catch((cause: unknown) => {
        if (!active || controller.signal.aborted) return
        setError(cause instanceof ApiError ? cause.message : 'Unable to load worker profiles. Look up your worker ID to continue.')
      })
      .finally(() => {
        if (active && !controller.signal.aborted) setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [session?.email, session?.userId, reloadCount])

  const lookupById = useCallback(async (workerId: number) => {
    if (!session || !Number.isInteger(workerId) || workerId < 1) {
      setError('Enter a valid worker ID.')
      return false
    }
    setLookupLoading(true)
    setError(null)
    try {
      const result = await getWorker(workerId)
      const matchesEmail = profileEmail(result) === session.email.trim().toLowerCase()
      if (result.userId !== session.userId && !matchesEmail) {
        setError('That worker profile does not match the signed-in account.')
        return false
      }
      setProfile(result)
      return true
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to look up that worker profile.')
      return false
    } finally {
      setLookupLoading(false)
    }
  }, [session])

  const replaceProfile = useCallback((updated: WorkerResponse) => {
    setProfile(updated)
  }, [])

  const retry = useCallback(() => setReloadCount((count) => count + 1), [])

  return { profile, loading, lookupLoading, error, lookupById, replaceProfile, retry }
}

export function WorkerProfileAccess({
  loading,
  lookupLoading,
  error,
  onLookup,
}: {
  loading: boolean
  lookupLoading: boolean
  error: string | null
  onLookup: (workerId: number) => Promise<boolean>
}) {
  const [workerId, setWorkerId] = useState('')

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await onLookup(Number(workerId))
  }

  return (
    <Card className="mx-auto max-w-xl space-y-4 border-customer-card-border p-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Worker profile lookup</h1>
        <p className="mt-1 text-sm text-slate-600">
          The profile directory did not identify your worker record. Enter its worker ID; the result is checked against your signed-in account.
        </p>
      </div>
      {error && <Toast message={error} variant="error" />}
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="worker-profile-id">Worker ID</label>
        <input
          id="worker-profile-id"
          inputMode="numeric"
          value={workerId}
          onChange={(event) => setWorkerId(event.target.value)}
          placeholder="Worker ID"
          className="min-w-0 flex-1 rounded-lg border border-customer-card-border px-3 py-2"
        />
        <Button type="submit" loading={lookupLoading || loading} disabled={lookupLoading || loading || !workerId.trim()}>
          Look up profile
        </Button>
      </form>
    </Card>
  )
}
