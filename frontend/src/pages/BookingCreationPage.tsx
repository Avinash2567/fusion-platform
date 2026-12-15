import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ExternalLink,
  MapPin,
  ShieldCheck,
  Wrench,
  Lock,
} from 'lucide-react'
import { fairPrice } from '@/api/ai'
import { getWorker } from '@/api/workers'
import { createBooking } from '@/api/bookings'
import type { FairPriceResponse, WorkerResponse } from '@/api/types'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Field } from '@/components/ui/Field'
import { Badge } from '@/components/ui/Badge'
import { Alert, PageLoader } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { Toast } from '@/components/ui/Toast'
import { formatINR, toApiDateTime } from '@/lib/format'
import { SKILL_LABEL } from '@/lib/labels'

export function BookingCreationPage() {
  const { workerId } = useParams<{ workerId: string }>()
  const navigate = useNavigate()

  const [worker, setWorker] = useState<WorkerResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)

  // Form state
  const [jobDescription, setJobDescription] = useState('')
  const [serviceTitle, setServiceTitle] = useState('')
  const [serviceAddress, setServiceAddress] = useState('')
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [scheduledDate, setScheduledDate] = useState('')
  const [scheduledTime, setScheduledTime] = useState('10:00')
  const [estimatedHours, setEstimatedHours] = useState('2.0')
  const [fairPriceEstimate, setFairPriceEstimate] = useState<FairPriceResponse | null>(null)
  const [fairPriceError, setFairPriceError] = useState<string | null>(null)
  const [estimatingPrice, setEstimatingPrice] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)

  // Validation & Submission state
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // Initialize minimum date (tomorrow or today)
  const todayStr = new Date().toISOString().split('T')[0]

  useEffect(() => {
    if (!workerId || Number.isNaN(Number(workerId))) {
      setFetchError('Invalid worker identifier specified.')
      setLoading(false)
      return
    }

    const controller = new AbortController()
    setLoading(true)
    setFetchError(null)

    getWorker(Number(workerId), controller.signal)
      .then((data) => {
        setWorker(data)
        setServiceTitle(`${SKILL_LABEL[data.skillCategory] ?? data.skillCategory} service`)
        // Set default date to tomorrow
        const tomorrow = new Date()
        tomorrow.setDate(tomorrow.getDate() + 1)
        setScheduledDate(tomorrow.toISOString().split('T')[0])
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        if (err instanceof ApiError) {
          setFetchError(err.message)
        } else {
          setFetchError('Unable to load worker information for booking.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [workerId])

  if (loading) {
    return <PageLoader label="Preparing booking form" />
  }

  if (fetchError || !worker) {
    return (
      <div className="space-y-6">
        <Link
          to="/workers"
          className="inline-flex items-center gap-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors"
        >
          <ArrowLeft className="size-4" aria-hidden /> Back to Find Workers
        </Link>
        <Alert tone="danger" title="Worker Unavailable">
          {fetchError ?? 'The specified worker profile could not be loaded.'}
        </Alert>
        <div>
          <Button variant="secondary" onClick={() => navigate('/workers')}>
            Return to Marketplace
          </Button>
        </div>
      </div>
    )
  }

  const hoursNum = parseFloat(estimatedHours) || 0
  const estimatedTotal = worker.hourlyRate * hoursNum
  const latitudeValue = Number(latitude)
  const longitudeValue = Number(longitude)
  const hasMapCoordinates =
    latitude.trim() !== '' &&
    longitude.trim() !== '' &&
    Number.isFinite(latitudeValue) &&
    Number.isFinite(longitudeValue) &&
    latitudeValue >= -90 &&
    latitudeValue <= 90 &&
    longitudeValue >= -180 &&
    longitudeValue <= 180
  const mapUrl = hasMapCoordinates
    ? `https://www.openstreetmap.org/?mlat=${latitudeValue}&mlon=${longitudeValue}#map=16/${latitudeValue}/${longitudeValue}`
    : null
  const mapEmbedUrl = hasMapCoordinates
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${longitudeValue - 0.01}%2C${latitudeValue - 0.01}%2C${longitudeValue + 0.01}%2C${latitudeValue + 0.01}&layer=mapnik&marker=${latitudeValue}%2C${longitudeValue}`
    : null

  const estimateFairPrice = async () => {
    setEstimatingPrice(true)
    setFairPriceError(null)
    try {
      const estimate = await fairPrice({
        serviceCategory: worker.skillCategory,
        estimatedHours: hoursNum,
        location: serviceAddress.trim() || worker.serviceArea,
      })
      if (estimate.suggestedHourlyRate <= 0) {
        setFairPriceEstimate(null)
        setFairPriceError('AI pricing is unavailable. The worker rate below remains available.')
      } else {
        setFairPriceEstimate(estimate)
      }
    } catch (error) {
      setFairPriceEstimate(null)
      setFairPriceError(error instanceof ApiError ? error.message : 'AI pricing is temporarily unavailable.')
    } finally {
      setEstimatingPrice(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setFieldErrors({})

    const errors: Record<string, string> = {}

    if (!jobDescription.trim()) {
      errors.jobDescription = 'Job description is required.'
    } else if (jobDescription.length > 1000) {
      errors.jobDescription = 'Job description must be 1000 characters or fewer.'
    }

    if (!scheduledDate) {
      errors.scheduledDate = 'Scheduled date is required.'
    }

    if (!scheduledTime) {
      errors.scheduledTime = 'Scheduled time is required.'
    }

    if (isNaN(hoursNum) || hoursNum < 0.5) {
      errors.estimatedHours = 'Estimated hours must be at least 0.5.'
    }

    // Verify scheduled datetime is in the future
    let apiScheduledTime = ''
    if (scheduledDate && scheduledTime) {
      const combined = `${scheduledDate}T${scheduledTime}`
      const chosen = new Date(combined)
      if (isNaN(chosen.getTime()) || chosen.getTime() <= Date.now()) {
        errors.scheduledDate = 'Scheduled date and time must be in the future.'
      } else {
        apiScheduledTime = toApiDateTime(combined)
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setSubmitting(true)
    try {
      const response = await createBooking({
        workerId: worker.id,
        serviceCategory: worker.skillCategory,
        jobDescription: jobDescription.trim(),
        scheduledTime: apiScheduledTime,
        estimatedHours: hoursNum,
        ...(serviceTitle.trim() ? { serviceTitle: serviceTitle.trim() } : {}),
        ...(serviceAddress.trim() ? { serviceAddress: serviceAddress.trim() } : {}),
        ...(hasMapCoordinates ? { latitude: latitudeValue, longitude: longitudeValue } : {}),
        scheduledAt: apiScheduledTime,
      })

      // Navigate to the newly created booking details
      navigate(`/bookings/${response.id}`)
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message)
        if (err.fieldErrors) {
          setFieldErrors(err.fieldErrors)
        }
      } else {
        setFormError('Failed to create booking. Please check your network and try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Navigation & Header */}
      <div>
        <Link
          to={`/workers/${worker.id}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors mb-4"
        >
          <ArrowLeft className="size-4" aria-hidden /> Back to {worker.fullName}'s Profile
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-on-surface">
          Create Service Booking
        </h1>
        <p className="text-sm text-on-surface-variant mt-1">
          Specify your project scope and schedule. Funds are held in escrow and released upon your
          sign-off.
        </p>
      </div>

      {formError && (
        <Alert tone="danger" title="Booking Request Error">
          {formError}
        </Alert>
      )}

      {worker.availabilityStatus !== 'AVAILABLE' && (
        <Alert tone="warning" title="Worker May Be Busy">
          This worker is currently marked as {worker.availabilityStatus.toLowerCase()}. The backend
          requires available status to accept new bookings.
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Selected Worker Summary Banner */}
            <Card className="border border-outline-variant/30 bg-surface-container-low p-5">
              <div className="flex items-center gap-4">
                <div className="size-12 rounded-xl bg-primary-container text-on-primary flex items-center justify-center font-bold text-lg shrink-0">
                  {worker.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-base text-on-surface">{worker.fullName}</p>
                    <Badge tone="brand">
                      {SKILL_LABEL[worker.skillCategory] ?? worker.skillCategory}
                    </Badge>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {formatINR(worker.hourlyRate)}/hr • Serving {worker.serviceArea}
                  </p>
                </div>
              </div>
            </Card>

            {/* Scope of Work */}
            <Card className="border border-outline-variant/30 bg-surface-container-lowest p-6 space-y-5">
              <h2 className="text-base font-semibold text-on-surface border-b border-outline-variant/20 pb-3">
                Job Requirements & Schedule
              </h2>

              {/* Service Category (Locked to worker's matched skill category) */}
              <Field
                id="service-category"
                label="Service Category"
                hint="Matches the verified trade certification of the selected craftsperson."
              >
                <div className="flex items-center gap-2 p-3 rounded-md bg-surface-container border border-outline-variant/30 text-sm text-on-surface font-medium">
                  <Wrench className="size-4 text-primary-container" />
                  <span>{SKILL_LABEL[worker.skillCategory] ?? worker.skillCategory}</span>
                  <span className="ml-auto text-xs text-on-surface-variant font-normal">
                    Verified Trade Match
                  </span>
                </div>
              </Field>

              <Input
                id="service-title"
                label="Service Title"
                value={serviceTitle}
                onChange={(event) => setServiceTitle(event.target.value)}
                placeholder="Short title for your service request"
              />

              {/* Job Description */}
              <Textarea
                id="job-description"
                label="Description / Notes"
                required
                error={fieldErrors.jobDescription}
                hint={`${jobDescription.length}/1000 characters. Detail the tasks, fixtures, and materials required.`}
                rows={4}
                placeholder="Describe what needs to be repaired, installed, or inspected..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                maxLength={1000}
              />

              <div className="space-y-3 rounded-xl border border-customer-card-border bg-customer-canvas p-4">
                <Input
                  id="service-address"
                  label="Service Address"
                  value={serviceAddress}
                  onChange={(event) => setServiceAddress(event.target.value)}
                  placeholder="Street address, city"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    id="latitude"
                    label="Latitude (optional)"
                    type="number"
                    step="any"
                    value={latitude}
                    onChange={(event) => setLatitude(event.target.value)}
                    placeholder="e.g. 12.9716"
                  />
                  <Input
                    id="longitude"
                    label="Longitude (optional)"
                    type="number"
                    step="any"
                    value={longitude}
                    onChange={(event) => setLongitude(event.target.value)}
                    placeholder="e.g. 77.5946"
                  />
                </div>
                {hasMapCoordinates && mapUrl && (
                  <button
                    type="button"
                    onClick={() => setMapOpen(true)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-customer-primary hover:text-customer-primary-hover"
                  >
                    <MapPin className="size-4" aria-hidden="true" />
                    Preview location on OpenStreetMap
                  </button>
                )}
                <p className="text-xs text-slate-600">
                  The booking API currently does not store service title, address, or coordinates; these fields are for planning only.
                </p>
              </div>

              {/* Date & Time Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="scheduled-date"
                  label="Scheduled Date"
                  type="date"
                  required
                  error={fieldErrors.scheduledDate}
                  min={todayStr}
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                />

                <Input
                  id="scheduled-time"
                  label="Preferred Time"
                  type="time"
                  required
                  error={fieldErrors.scheduledTime}
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                />
              </div>

              {/* Estimated Duration */}
              <Input
                id="estimated-hours"
                label="Estimated Hours"
                type="number"
                required
                error={fieldErrors.estimatedHours}
                hint="Minimum 0.5 hours. Used to calculate initial escrow reserve."
                step="0.5"
                min="0.5"
                max="100"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
              />
            </Card>
          </div>

          {/* Right Column: Escrow & Price Breakdown */}
          <div className="space-y-6">
            <Card className="border border-outline-variant/30 bg-surface-container-lowest p-6 space-y-5">
              <h3 className="font-semibold text-base text-on-surface border-b border-outline-variant/20 pb-3">
                Cost & Escrow Estimate
              </h3>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center text-on-surface-variant">
                  <span>Hourly Worker Rate</span>
                  <span className="font-medium text-on-surface">
                    {formatINR(worker.hourlyRate)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-on-surface-variant">
                  <span>Estimated Duration</span>
                  <span className="font-medium text-on-surface">
                    {hoursNum > 0 ? `${hoursNum} hrs` : '0 hrs'}
                  </span>
                </div>

                <div className="flex justify-between items-center text-on-surface-variant">
                  <span>Platform Fee</span>
                  <span className="font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-xs font-semibold">
                    0% Transparent
                  </span>
                </div>

                <div className="pt-4 border-t border-outline-variant/30 flex justify-between items-baseline">
                  <div>
                    <span className="font-bold text-base text-on-surface">Estimated Total</span>
                    <p className="text-xs text-on-surface-variant">Held in platform escrow</p>
                  </div>
                  <span className="text-2xl font-bold tracking-tight text-on-surface">
                    {formatINR(estimatedTotal)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-customer-card-border bg-customer-canvas p-4">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-sm font-semibold text-slate-900">Optional AI fair-price estimate</h4>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void estimateFairPrice()}
                    disabled={estimatingPrice || hoursNum < 0.5}
                  >
                    {estimatingPrice ? 'Estimating…' : 'Estimate'}
                  </Button>
                </div>
                {fairPriceError && <Toast message={fairPriceError} variant="error" className="mt-3" />}
                {fairPriceEstimate && (
                  <div className="mt-3 space-y-1 text-sm text-slate-700">
                    <p>Suggested hourly rate: <strong>{formatINR(fairPriceEstimate.suggestedHourlyRate)}</strong></p>
                    <p>Estimated total: <strong>{formatINR(fairPriceEstimate.estimatedTotal)}</strong></p>
                    <p className="text-xs text-slate-500">{fairPriceEstimate.reasoning}</p>
                  </div>
                )}
              </div>

              {/* Escrow Guarantee Pill */}
              <div className="rounded-xl bg-secondary-container/50 border border-outline-variant/20 p-3.5 space-y-1.5 text-xs text-on-secondary-fixed-variant">
                <div className="flex items-center gap-1.5 font-semibold text-primary-container">
                  <ShieldCheck className="size-4" />
                  <span>Escrow Safe Guarantee</span>
                </div>
                <p className="leading-relaxed">
                  Funds will be reserved in platform escrow. Payment is released only after you
                  inspect and sign off on completed milestones.
                </p>
              </div>

              <Button
                type="submit"
                size="lg"
                fullWidth
                loading={submitting}
                disabled={submitting || worker.availabilityStatus !== 'AVAILABLE'}
              >
                Confirm & Create Booking
              </Button>
            </Card>

            <Card className="border border-outline-variant/30 bg-surface-container-low p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-on-surface">
                <Lock className="size-3.5 text-primary-container" />
                <span>Next Steps After Booking</span>
              </div>
              <ul className="text-xs text-on-surface-variant space-y-1.5 list-disc list-inside">
                <li>Booking starts in <strong>PENDING</strong> status.</li>
                <li>{worker.fullName} reviews the scope and accepts.</li>
                <li>You track status updates directly in real-time.</li>
              </ul>
            </Card>
          </div>
        </div>
      </form>

      <Modal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        title="Service location preview"
        description={serviceAddress || 'Map location based on the entered coordinates.'}
        size="lg"
      >
        {mapEmbedUrl && mapUrl && (
          <div className="space-y-3">
            <iframe
              title="OpenStreetMap location preview"
              src={mapEmbedUrl}
              className="h-72 w-full rounded-lg border border-customer-card-border"
              loading="lazy"
            />
            <a
              href={mapUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold text-customer-primary hover:text-customer-primary-hover"
            >
              Open in OpenStreetMap <ExternalLink className="size-4" aria-hidden="true" />
            </a>
          </div>
        )}
      </Modal>
    </div>
  )
}
