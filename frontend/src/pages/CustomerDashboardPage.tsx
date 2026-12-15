import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Search, Sparkles, Wrench } from 'lucide-react'
import { fairPrice, smartMatch } from '@/api/ai'
import { ApiError } from '@/api/client'
import { listServices, type ServiceResponse } from '@/api/services'
import { SKILL_CATEGORIES, type FairPriceResponse, type MatchedWorker, type SkillCategory } from '@/api/types'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/Skeleton'
import { Toast } from '@/components/ui/Toast'
import { formatINR } from '@/lib/format'
import { SKILL_LABEL } from '@/lib/labels'

type CategoryFilter = SkillCategory | 'ALL'

const categoryOptions: { value: CategoryFilter; label: string }[] = [
  { value: 'ALL', label: 'All services' },
  ...SKILL_CATEGORIES.map((value) => ({ value, label: SKILL_LABEL[value] })),
]

function serviceDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hours = minutes / 60
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} hr${hours === 1 ? '' : 's'}`
}

export function CustomerDashboardPage() {
  const navigate = useNavigate()
  const [category, setCategory] = useState<CategoryFilter>('ALL')
  const [services, setServices] = useState<ServiceResponse[]>([])
  const [servicesLoading, setServicesLoading] = useState(true)
  const [servicesError, setServicesError] = useState<string | null>(null)
  const [searchText, setSearchText] = useState('')
  const [requirement, setRequirement] = useState('')
  const [location, setLocation] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [matches, setMatches] = useState<MatchedWorker[]>([])
  const [reasoning, setReasoning] = useState<string | null>(null)
  const [priceEstimate, setPriceEstimate] = useState<FairPriceResponse | null>(null)
  const [aiWarning, setAiWarning] = useState<string | null>(null)
  const [toast, setToast] = useState<{ message: string; variant: 'success' | 'error' } | null>(null)
  const [selectedService, setSelectedService] = useState<ServiceResponse | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setServicesLoading(true)
    setServicesError(null)
    listServices(category === 'ALL' ? undefined : category, controller.signal)
      .then(setServices)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        const message = error instanceof ApiError ? error.message : 'Services could not be loaded.'
        setServicesError(message)
        setToast({ message, variant: 'error' })
      })
      .finally(() => {
        if (!controller.signal.aborted) setServicesLoading(false)
      })
    return () => controller.abort()
  }, [category])

  const visibleServices = useMemo(() => {
    const query = searchText.trim().toLowerCase()
    if (!query) return services
    return services.filter((service) =>
      `${service.title} ${service.description} ${SKILL_LABEL[service.skillCategory]}`.toLowerCase().includes(query),
    )
  }, [searchText, services])

  async function runSmartSearch(event: FormEvent<HTMLFormElement>, queryOverride?: string) {
    event.preventDefault()
    const query = (queryOverride ?? requirement).trim()
    if (!query) {
      setAiWarning('Describe the service you need to get a smart match.')
      return
    }

    setAiLoading(true)
    setAiWarning(null)
    setMatches([])
    setReasoning(null)
    setPriceEstimate(null)
    const serviceCategory = category === 'ALL' ? 'GENERAL' : category
    const [matchResult, priceResult] = await Promise.allSettled([
      smartMatch({
        requirement: query,
        location: location.trim(),
        context: category === 'ALL' ? undefined : category,
      }),
      fairPrice({ serviceCategory, estimatedHours: 2, location: location.trim() }),
    ])

    const warnings: string[] = []
    if (matchResult.status === 'fulfilled') {
      setMatches(matchResult.value.matches ?? [])
      setReasoning(matchResult.value.aiReasoning || null)
      if (matchResult.value.matches.length === 0) warnings.push('No matches were returned; browse the worker directory instead.')
    } else {
      const error = matchResult.reason
      warnings.push(error instanceof ApiError ? error.message : 'Smart matching is temporarily unavailable.')
    }

    if (priceResult.status === 'fulfilled' && priceResult.value.suggestedHourlyRate > 0) {
      setPriceEstimate(priceResult.value)
    } else {
      warnings.push('A fair-price estimate is currently unavailable.')
    }

    if (warnings.length > 0) {
      setAiWarning(warnings.join(' '))
      setToast({ message: 'AI assistance is limited right now. You can still browse services and workers.', variant: 'error' })
    } else {
      setToast({ message: 'Smart match and price estimate are ready.', variant: 'success' })
    }
    setAiLoading(false)
  }

  const selectedCategory = selectedService ? SKILL_LABEL[selectedService.skillCategory] : ''

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {toast && (
        <div className="fixed right-4 top-20 z-40 w-[min(24rem,calc(100vw-2rem))]">
          <Toast
            message={toast.message}
            variant={toast.variant}
            onDismiss={() => setToast(null)}
          />
        </div>
      )}

      <section className="overflow-hidden rounded-3xl bg-customer-primary px-6 py-8 text-white sm:px-10 sm:py-12">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/70">Customer dashboard</p>
        <h1 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">Find trusted help for your home.</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">
          Browse cooperative services, compare local workers, and plan your next project.
        </p>
        <form
          onSubmit={(event) => {
            setRequirement(searchText)
            void runSmartSearch(event, searchText)
          }}
          className="mt-7 flex flex-col gap-3 rounded-2xl bg-white p-2 sm:flex-row"
        >
          <label className="flex min-w-0 flex-1 items-center gap-3 px-3 text-slate-500">
            <Search className="size-5 shrink-0" aria-hidden="true" />
            <span className="sr-only">Search services</span>
            <input
              value={searchText}
              onChange={(event) => {
                setSearchText(event.target.value)
                setRequirement(event.target.value)
              }}
              placeholder="What do you need help with?"
              className="w-full border-0 bg-transparent py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400"
            />
          </label>
          <Button type="submit" className="bg-customer-primary text-white hover:bg-customer-primary-hover">
            <Sparkles className="mr-2 size-4" aria-hidden="true" />
            Find help
          </Button>
        </form>
      </section>

      <section aria-labelledby="services-title" className="space-y-5">
        <div>
          <h2 id="services-title" className="text-2xl font-semibold text-slate-900">Services Catalog</h2>
          <p className="mt-1 text-sm text-slate-600">Choose a service and find available workers in your area.</p>
        </div>
        <div role="group" aria-label="Filter services by skill" className="flex flex-wrap gap-2">
          {categoryOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setCategory(option.value)}
              aria-pressed={category === option.value}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                category === option.value
                  ? 'border-customer-primary bg-customer-primary text-white'
                  : 'border-customer-card-border bg-white text-slate-700 hover:border-customer-primary'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {servicesLoading && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <Card key={index} className="space-y-4 border border-customer-card-border p-5">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-1/2" />
              </Card>
            ))}
          </div>
        )}
        {!servicesLoading && servicesError && (
          <Card className="border border-red-200 bg-red-50 p-5 text-sm text-red-800" role="alert">
            {servicesError}
          </Card>
        )}
        {!servicesLoading && !servicesError && visibleServices.length === 0 && (
          <EmptyState
            icon={<Wrench className="size-10" aria-hidden="true" />}
            title={searchText ? 'No matching services' : 'No services available yet'}
            description={searchText ? 'Try another search or browse workers directly.' : 'Check back soon for services in your area.'}
            action={<Link className="font-semibold text-customer-primary underline" to="/workers">Browse workers</Link>}
          />
        )}
        {!servicesLoading && !servicesError && visibleServices.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleServices.map((service) => (
              <Card key={service.id} className="flex flex-col border border-customer-card-border bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold text-slate-900">{service.title}</h3>
                  <Badge tone="brand">{SKILL_LABEL[service.skillCategory]}</Badge>
                </div>
                <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600">{service.description}</p>
                <div className="mt-5 flex items-center justify-between border-t border-customer-card-border pt-4">
                  <div>
                    <p className="font-semibold text-customer-primary">{formatINR(service.basePrice)}</p>
                    <p className="text-xs text-slate-500">{serviceDuration(service.estimatedDurationMinutes)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedService(service)}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-customer-primary hover:text-customer-primary-hover"
                  >
                    Details <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="smart-match-title">
        <Card className="border border-customer-card-border bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-customer-primary">
                <Sparkles className="size-5" aria-hidden="true" />
                <h2 id="smart-match-title" className="text-xl font-semibold">AI Smart Match & Fair Price</h2>
              </div>
              <p className="mt-1 text-sm text-slate-600">Describe your project for suggested workers and a price estimate.</p>
            </div>
          </div>
          <form onSubmit={runSmartSearch} className="mt-5 grid gap-3 sm:grid-cols-[1fr_14rem_auto]">
            <label className="sr-only" htmlFor="project-requirement">Project description</label>
            <input
              id="project-requirement"
              value={requirement}
              onChange={(event) => setRequirement(event.target.value)}
              placeholder="e.g. Repair a leaking kitchen tap"
              className="rounded-xl border border-customer-card-border px-4 py-2.5 text-sm outline-none focus:border-customer-primary"
            />
            <label className="sr-only" htmlFor="project-location">Location</label>
            <input
              id="project-location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="City or area"
              className="rounded-xl border border-customer-card-border px-4 py-2.5 text-sm outline-none focus:border-customer-primary"
            />
            <Button type="submit" disabled={aiLoading} className="bg-customer-primary text-white hover:bg-customer-primary-hover">
              {aiLoading ? 'Thinking…' : 'Get suggestions'}
            </Button>
          </form>
          {aiWarning && <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{aiWarning}</p>}
          {reasoning && <p className="mt-4 text-sm text-slate-600">{reasoning}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {priceEstimate && (
              <p className="rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-900">
                Suggested rate: <strong>{formatINR(priceEstimate.suggestedHourlyRate)}/hr</strong>
                {' · '}Estimated total: <strong>{formatINR(priceEstimate.estimatedTotal)}</strong>
              </p>
            )}
            {matches.map((match) => (
              <Link
                key={match.workerId}
                to={`/workers/${match.workerId}`}
                className="rounded-full border border-customer-card-border px-3 py-1.5 text-sm font-medium text-customer-primary hover:bg-customer-canvas"
              >
                {match.name} · {match.skillCategory}
              </Link>
            ))}
            {!aiLoading && matches.length === 0 && !aiWarning && reasoning && (
              <p className="text-sm text-slate-500">No worker matches yet. <Link className="font-semibold text-customer-primary underline" to="/workers">Browse all workers</Link>.</p>
            )}
          </div>
        </Card>
      </section>

      <Modal
        open={selectedService !== null}
        onClose={() => setSelectedService(null)}
        title={selectedService?.title ?? 'Service details'}
        description={selectedService?.description}
        footer={
          selectedService && (
            <Button
              onClick={() => {
                const service = selectedService
                setSelectedService(null)
                navigate(`/workers?category=${encodeURIComponent(service.skillCategory)}`)
              }}
            >
              Find {selectedCategory} workers
            </Button>
          )
        }
      >
        {selectedService && (
          <div className="space-y-3 text-sm text-slate-700">
            <p><strong>Base price:</strong> {formatINR(selectedService.basePrice)}</p>
            <p><strong>Typical duration:</strong> {serviceDuration(selectedService.estimatedDurationMinutes)}</p>
            <p><strong>Category:</strong> {selectedCategory}</p>
          </div>
        )}
      </Modal>
    </div>
  )
}
