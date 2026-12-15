import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Plus, Search } from 'lucide-react'
import { ApiError } from '@/api/client'
import { createService, deleteService, listAllServices, updateService, type ServiceMutationRequest, type ServiceResponse } from '@/api/services'
import { SKILL_CATEGORIES, type SkillCategory } from '@/api/types'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatINR } from '@/lib/format'
import { SKILL_LABEL } from '@/lib/labels'

interface ServiceFormValues {
  title: string
  skillCategory: SkillCategory
  description: string
  basePrice: string
  estimatedDurationMinutes: string
  active: boolean
}

const EMPTY_FORM: ServiceFormValues = {
  title: '',
  skillCategory: 'ELECTRICIAN',
  description: '',
  basePrice: '',
  estimatedDurationMinutes: '60',
  active: true,
}

export function AdminServicesPage() {
  const [services, setServices] = useState<ServiceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [editing, setEditing] = useState<ServiceResponse | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ServiceResponse | null>(null)
  const [form, setForm] = useState<ServiceFormValues>(EMPTY_FORM)

  const loadServices = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await listAllServices()
      setServices(Array.isArray(result) ? result : [])
    } catch (cause) {
      setServices([])
      setError(cause instanceof ApiError
        ? cause.status === 404 || cause.status === 405
          ? 'The all-services endpoint is not available yet.'
          : cause.message
        : 'Unable to load the services catalogue.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadServices()
  }, [loadServices])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return services
    return services.filter((service) =>
      `${service.title} ${service.description} ${SKILL_LABEL[service.skillCategory]}`.toLowerCase().includes(normalized),
    )
  }, [services, query])

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormOpen(true)
  }

  const openEdit = (service: ServiceResponse) => {
    setEditing(service)
    setForm({
      title: service.title,
      skillCategory: service.skillCategory,
      description: service.description,
      basePrice: String(service.basePrice),
      estimatedDurationMinutes: String(service.estimatedDurationMinutes),
      active: service.active,
    })
    setFormOpen(true)
  }

  const saveService = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const basePrice = Number(form.basePrice)
    const estimatedDurationMinutes = Number(form.estimatedDurationMinutes)
    if (!Number.isFinite(basePrice) || basePrice <= 0 || !Number.isInteger(estimatedDurationMinutes) || estimatedDurationMinutes < 1) {
      setError('Enter a positive base price and a positive whole-number duration.')
      return
    }
    const payload: ServiceMutationRequest = {
      title: form.title.trim(),
      skillCategory: form.skillCategory,
      description: form.description.trim(),
      basePrice,
      estimatedDurationMinutes,
      active: form.active,
    }
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      if (editing) await updateService(editing.id, payload)
      else await createService(payload)
      setFormOpen(false)
      setSuccess(editing ? 'Service updated.' : 'Service created.')
      await loadServices()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Service changes could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      await deleteService(deleteTarget.id)
      setDeleteTarget(null)
      setSuccess(`Service "${deleteTarget.title}" deleted.`)
      await loadServices()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Service could not be deleted.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-admin-accent">Catalogue management</p>
          <h1 className="mt-1 text-3xl font-bold text-stone-900">Services Catalogue</h1>
        </div>
        <Button leftIcon={<Plus className="size-4" />} onClick={openCreate}>Create service</Button>
      </header>

      {error && <Toast message={error} variant="error" onDismiss={() => setError(null)} />}
      {success && <Toast message={success} variant="success" onDismiss={() => setSuccess(null)} />}

      <label className="relative block">
        <span className="sr-only">Search services</span>
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" aria-hidden="true" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, description, or category" className="w-full rounded-lg border border-stone-300 bg-white py-2.5 pl-10 pr-3" />
      </label>

      {loading ? (
        <div className="space-y-3"><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No services found" description={error ? 'The services endpoint could not be loaded.' : 'Create a service or adjust your search.'} />
      ) : (
        <Card className="overflow-x-auto border-stone-200">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-admin-canvas text-xs uppercase tracking-wide text-stone-600">
              <tr>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Base price</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {filtered.map((service) => (
                <tr key={service.id} className="align-top">
                  <td className="px-4 py-4">
                    <p className="font-semibold text-stone-900">{service.title}</p>
                    <p className="mt-1 max-w-md text-xs text-stone-600">{service.description}</p>
                  </td>
                  <td className="px-4 py-4">{SKILL_LABEL[service.skillCategory]}</td>
                  <td className="px-4 py-4 font-medium tabular-nums">{formatINR(service.basePrice)}</td>
                  <td className="px-4 py-4 tabular-nums">{service.estimatedDurationMinutes} min</td>
                  <td className="px-4 py-4"><Badge tone={service.active ? 'success' : 'neutral'} dot>{service.active ? 'Active' : 'Inactive'}</Badge></td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="secondary" onClick={() => openEdit(service)}>Edit</Button>
                      <Button size="sm" variant="danger" onClick={() => setDeleteTarget(service)}>Delete</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit service' : 'Create service'}
        description="Manage the public catalogue entry."
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button type="submit" form="admin-service-form" loading={saving}>{editing ? 'Save changes' : 'Create service'}</Button>
          </>
        }
      >
        <form id="admin-service-form" onSubmit={saveService} className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm font-medium text-stone-700 sm:col-span-2">Title<input required maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="w-full rounded-lg border border-stone-300 px-3 py-2" /></label>
          <label className="space-y-1 text-sm font-medium text-stone-700">Skill category<select value={form.skillCategory} onChange={(event) => setForm({ ...form, skillCategory: event.target.value as SkillCategory })} className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2">{SKILL_CATEGORIES.map((category) => <option key={category} value={category}>{SKILL_LABEL[category]}</option>)}</select></label>
          <label className="space-y-1 text-sm font-medium text-stone-700">Base price (INR)<input required type="number" min="0.01" step="0.01" value={form.basePrice} onChange={(event) => setForm({ ...form, basePrice: event.target.value })} className="w-full rounded-lg border border-stone-300 px-3 py-2 tabular-nums" /></label>
          <label className="space-y-1 text-sm font-medium text-stone-700">Estimated duration (minutes)<input required type="number" min="1" step="1" value={form.estimatedDurationMinutes} onChange={(event) => setForm({ ...form, estimatedDurationMinutes: event.target.value })} className="w-full rounded-lg border border-stone-300 px-3 py-2 tabular-nums" /></label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium text-stone-700"><input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} /> Active</label>
          <label className="space-y-1 text-sm font-medium text-stone-700 sm:col-span-2">Description<textarea required maxLength={1000} rows={4} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="w-full rounded-lg border border-stone-300 px-3 py-2" /></label>
        </form>
      </Modal>

      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete service?"
        description={deleteTarget ? `Delete "${deleteTarget.title}" from the service catalogue?` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" loading={saving} onClick={() => void confirmDelete()}>Delete service</Button>
          </>
        }
      />
    </div>
  )
}
