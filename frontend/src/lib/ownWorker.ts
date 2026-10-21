import { listWorkers } from '@/api/workers'
import type { WorkerResponse } from '@/api/types'

/** Session stores userId; worker APIs use WorkerProfile.id. */
export async function loadOwnWorker(userId: number, signal?: AbortSignal): Promise<WorkerResponse | null> {
  const workers = await listWorkers(signal)
  return workers.find((w) => w.userId === userId) ?? null
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name
}
