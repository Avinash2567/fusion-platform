import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Info,
  Lock,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'

type ViewMode = 'honest' | 'preview' | 'skeleton' | 'error'
type CategoryFilter = 'all' | 'upcoming' | 'completed' | 'cancelled'

export function MyBookingsPage() {
  const navigate = useNavigate()
  const [viewMode, setViewMode] = useState<ViewMode>('honest')
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all')
  const [lookupId, setLookupId] = useState('')

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault()
    if (lookupId.trim()) {
      navigate(`/bookings/${lookupId.trim()}`)
    }
  }

  return (
    <div className="space-y-8">
      {/* Architectural Integration Notice Banner (Matching Stitch code.html) */}
      <aside className="rounded-xl border border-outline-variant/40 bg-surface-container-high p-4 text-on-surface-variant">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-1.5 rounded-lg bg-surface-container text-primary-container shrink-0 mt-0.5">
              <Info className="size-4" aria-hidden />
            </div>
            <div className="text-sm">
              <span className="font-semibold text-primary-container uppercase tracking-wide mr-1.5 text-xs">
                Architecture Status: Backend Integration Notice
              </span>
              <span>
                — The Spring Boot backend currently implements single-booking retrieval (
                <code className="bg-surface-container px-1 py-0.5 rounded text-xs font-mono text-on-surface">
                  GET /api/v1/bookings/{'{id}'}
                </code>
                ) but does not provide a customer bookings collection endpoint. Individual bookings
                can be accessed directly via their ID.
              </span>
            </div>
          </div>
          <div className="shrink-0 self-end md:self-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-secondary-container rounded-full text-on-secondary-fixed-variant text-xs font-semibold">
              <span className="size-1.5 rounded-full bg-primary-container animate-pulse" />
              Ready for REST Spec
            </span>
          </div>
        </div>
      </aside>

      {/* Header Section & View Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-on-surface-variant">
            <span>Customer Portal</span>
            <ChevronRight className="size-3.5" />
            <span className="text-primary-container">Engagement Records</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-on-surface">
            My Bookings
          </h1>
          <p className="text-sm text-on-surface-variant">
            Track scheduled trade visits, milestone progress, and escrow payment status.
          </p>
        </div>

        {/* Interactive Mode Switcher (Matching Stitch design.html controls) */}
        <div className="bg-surface-container-low p-1.5 rounded-xl flex items-center flex-wrap gap-1 shadow-xs border border-outline-variant/30">
          <span className="text-xs uppercase tracking-wider text-on-surface-variant px-2 font-medium hidden sm:inline-block">
            View:
          </span>
          <button
            type="button"
            onClick={() => setViewMode('honest')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'honest'
                ? 'bg-primary-container text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            Live State (Honest)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'preview'
                ? 'bg-primary-container text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            Design Preview (3)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('skeleton')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'skeleton'
                ? 'bg-primary-container text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            Skeleton
          </button>
          <button
            type="button"
            onClick={() => setViewMode('error')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'error'
                ? 'bg-primary-container text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            API Error
          </button>
        </div>
      </div>

      {/* Direct Booking Lookup by ID card */}
      <Card className="border border-outline-variant/30 bg-surface-container-lowest p-5 sm:p-6">
        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1">
            <Input
              id="booking-lookup"
              label="Direct Booking Lookup by ID"
              placeholder="Enter Booking ID (e.g. 1, 2, 88219)"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
            />
          </div>
          <div className="sm:self-end">
            <Button type="submit" variant="primary" leftIcon={<Search className="size-4" />}>
              Open Booking
            </Button>
          </div>
        </form>
      </Card>

      {/* VIEW: Honest State (Default when backend has no list endpoint) */}
      {viewMode === 'honest' && (
        <Card className="flex flex-col items-center justify-center text-center p-8 sm:p-12 bg-surface-container-lowest border border-dashed border-outline-variant rounded-2xl min-h-[380px] space-y-4">
          <div className="size-16 sm:size-20 rounded-full bg-surface-container flex items-center justify-center text-primary-container">
            <Wrench className="size-8 sm:size-10" aria-hidden />
          </div>

          <div className="max-w-md space-y-2">
            <h3 className="text-xl sm:text-2xl font-bold text-on-surface">
              No Booking List Endpoint Available
            </h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              The platform backend does not currently provide a customer bookings collection endpoint (
              <code className="text-xs bg-surface-container px-1 py-0.5 rounded font-mono">
                GET /bookings
              </code>
              ). However, every booking you create exists and can be viewed directly using its ID
              above.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button onClick={() => navigate('/workers')}>Browse Verified Workers</Button>
            <Button variant="secondary" onClick={() => setViewMode('preview')}>
              View Stitch Design Preview
            </Button>
          </div>
        </Card>
      )}

      {/* VIEW: Stitch Architecture Preview */}
      {viewMode === 'preview' && (
        <div className="space-y-6">
          {/* Filter Bar & Escrow Stat */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  categoryFilter === 'all'
                    ? 'bg-primary-container text-on-primary'
                    : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
                }`}
              >
                All Bookings (3)
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('upcoming')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  categoryFilter === 'upcoming'
                    ? 'bg-primary-container text-on-primary'
                    : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Upcoming / In Progress (2)
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('completed')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  categoryFilter === 'completed'
                    ? 'bg-primary-container text-on-primary'
                    : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Completed (1)
              </button>
            </div>

            <div className="flex items-center gap-2 px-3.5 py-1.5 bg-surface-container-lowest border border-outline-variant/30 rounded-xl shadow-xs self-start md:self-auto text-xs">
              <ShieldCheck className="size-4 text-primary-container" />
              <span className="text-on-surface font-semibold">
                <span className="text-on-surface-variant font-normal">Active In Escrow:</span> $592.00
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
            <strong>Architecture Preview Notice:</strong> The cards below demonstrate the Google
            Stitch Crafted Living UI components with mock engagement data. Real bookings created
            via <code>/book/:workerId</code> can be loaded using their individual ID in the lookup box above.
          </div>

          {/* Cards Stack */}
          <div className="space-y-5">
            {/* CARD 1: Accepted / Upcoming */}
            {(categoryFilter === 'all' || categoryFilter === 'upcoming') && (
              <Card className="border border-outline-variant/30 bg-surface-container-lowest rounded-2xl p-6 sm:p-8 hover:shadow-md transition-all">
                <div className="flex flex-col lg:flex-row gap-6 justify-between">
                  <div className="flex flex-col sm:flex-row gap-5 flex-1">
                    {/* Pro Avatar */}
                    <div className="size-16 rounded-2xl bg-primary-container text-on-primary flex items-center justify-center font-bold text-xl shrink-0 shadow-xs">
                      MV
                    </div>

                    {/* Card Content */}
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                            #FSN-88219
                          </span>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-fixed-variant text-xs font-bold">
                            <span className="size-2 rounded-full bg-primary-container" />
                            ACCEPTED
                          </span>
                        </div>
                        <div className="lg:hidden text-right font-bold text-lg text-on-surface">
                          $252.00
                        </div>
                      </div>

                      <div>
                        <h2 className="font-semibold text-lg text-on-surface">Marcus Vance</h2>
                        <p className="text-xs text-on-surface-variant">
                          Licensed Electrician • Master Guild ID #E-9410
                        </p>
                      </div>

                      <div className="py-1">
                        <h3 className="font-semibold text-base text-on-surface">
                          Level 2 EV Charger Installation & Dedicated 50A Circuit
                        </h3>
                        <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                          Complete exterior conduit run, 50A breaker integration with secondary
                          panel load test, and hardware wall mounting.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-on-surface">
                        <div className="flex items-center gap-2">
                          <Clock className="size-4 text-primary-container" />
                          <div>
                            <span className="text-on-surface-variant block uppercase text-[10px]">
                              Scheduled Visit
                            </span>
                            <span className="font-medium">Thursday, Oct 24 • 9:00 AM - 12:00 PM</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <MapPin className="size-4 text-primary-container" />
                          <div>
                            <span className="text-on-surface-variant block uppercase text-[10px]">
                              Service Site
                            </span>
                            <span className="font-medium">1420 SE Belmont St, Portland</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Financials Column */}
                  <div className="flex flex-col justify-between items-start lg:items-end gap-4 border-t lg:border-t-0 border-outline-variant/30 pt-4 lg:pt-0">
                    <div className="lg:text-right">
                      <span className="text-[10px] uppercase tracking-wider text-on-surface-variant font-medium">
                        Total Investment
                      </span>
                      <div className="text-2xl font-bold tracking-tight text-on-surface">
                        $252.00
                      </div>
                      <div className="inline-flex items-center gap-1 text-primary-container text-xs font-medium mt-0.5">
                        <Lock className="size-3.5" />
                        <span>Escrow Hold Active</span>
                      </div>
                    </div>

                    <div className="w-full sm:w-auto">
                      <Button
                        size="md"
                        onClick={() => navigate('/bookings/88219')}
                        rightIcon={<ExternalLink className="size-3.5" />}
                      >
                        View Booking Details
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* CARD 2: In Progress */}
            {(categoryFilter === 'all' || categoryFilter === 'upcoming') && (
              <Card className="border border-outline-variant/30 bg-surface-container-lowest rounded-2xl p-6 sm:p-8 hover:shadow-md transition-all">
                <div className="flex flex-col lg:flex-row gap-6 justify-between">
                  <div className="flex flex-col sm:flex-row gap-5 flex-1">
                    <div className="size-16 rounded-2xl bg-amber-800 text-white flex items-center justify-center font-bold text-xl shrink-0 shadow-xs">
                      JC
                    </div>

                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                            #FSN-79402
                          </span>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold">
                            <span className="size-2 rounded-full bg-amber-600 animate-pulse" />
                            IN_PROGRESS
                          </span>
                        </div>
                        <div className="lg:hidden text-right font-bold text-lg text-on-surface">
                          $340.00
                        </div>
                      </div>

                      <div>
                        <h2 className="font-semibold text-lg text-on-surface">Julian Chen</h2>
                        <p className="text-xs text-on-surface-variant">
                          Master Carpenter • Fine Joinery Guild
                        </p>
                      </div>

                      <div className="py-1">
                        <h3 className="font-semibold text-base text-on-surface">
                          Custom Built-in Bookshelves Framing
                        </h3>
                        <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                          Rough framing stage, stud reinforcement, and dimension verification for
                          floor-to-ceiling white oak cabinetry.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-on-surface">
                        <div className="flex items-center gap-2">
                          <Clock className="size-4 text-amber-800" />
                          <div>
                            <span className="text-on-surface-variant block uppercase text-[10px]">
                              Milestone Status
                            </span>
                            <span className="font-medium">Started Today • Active On Site</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <MapPin className="size-4 text-primary-container" />
                          <div>
                            <span className="text-on-surface-variant block uppercase text-[10px]">
                              Service Site
                            </span>
                            <span className="font-medium">1420 SE Belmont St, Portland</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between items-start lg:items-end gap-4 border-t lg:border-t-0 border-outline-variant/30 pt-4 lg:pt-0">
                    <div className="lg:text-right">
                      <span className="text-[10px] uppercase tracking-wider text-on-surface-variant font-medium">
                        Milestone Total
                      </span>
                      <div className="text-2xl font-bold tracking-tight text-on-surface">
                        $340.00
                      </div>
                      <div className="inline-flex items-center gap-1 text-primary-container text-xs font-medium mt-0.5">
                        <Lock className="size-3.5" />
                        <span>Escrow Hold Active</span>
                      </div>
                    </div>

                    <div className="w-full sm:w-auto">
                      <Button
                        size="md"
                        onClick={() => navigate('/bookings/79402')}
                        rightIcon={<ExternalLink className="size-3.5" />}
                      >
                        View Booking Details
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* CARD 3: Completed */}
            {(categoryFilter === 'all' || categoryFilter === 'completed') && (
              <Card className="border border-outline-variant/30 bg-surface-container-lowest rounded-2xl p-6 sm:p-8 hover:shadow-md transition-all">
                <div className="flex flex-col lg:flex-row gap-6 justify-between">
                  <div className="flex flex-col sm:flex-row gap-5 flex-1">
                    <div className="size-16 rounded-2xl bg-secondary text-white flex items-center justify-center font-bold text-xl shrink-0 shadow-xs">
                      SL
                    </div>

                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                            #FSN-64110
                          </span>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high text-on-surface-variant text-xs font-bold">
                            <CheckCircle2 className="size-3.5 text-secondary" />
                            COMPLETED
                          </span>
                        </div>
                        <div className="lg:hidden text-right font-bold text-lg text-on-surface">
                          $216.00
                        </div>
                      </div>

                      <div>
                        <h2 className="font-semibold text-lg text-on-surface">Sarah Lindqvist</h2>
                        <p className="text-xs text-on-surface-variant">
                          Residential Plumber • State Licensed Journeyman
                        </p>
                      </div>

                      <div className="py-1">
                        <h3 className="font-semibold text-base text-on-surface">
                          Water Heater Thermostat & Pressure Valve Replacement
                        </h3>
                        <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                          Dual heating element test, emergency shutoff valve overhaul, and
                          expansion chamber flush verification.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-on-surface">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="size-4 text-secondary" />
                          <div>
                            <span className="text-on-surface-variant block uppercase text-[10px]">
                              Completed On
                            </span>
                            <span className="font-medium">Oct 12 • Client Signed Off</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <ShieldCheck className="size-4 text-secondary" />
                          <div>
                            <span className="text-on-surface-variant block uppercase text-[10px]">
                              30-Day Guild Warranty
                            </span>
                            <span className="font-medium">Active through Nov 11</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between items-start lg:items-end gap-4 border-t lg:border-t-0 border-outline-variant/30 pt-4 lg:pt-0">
                    <div className="lg:text-right">
                      <span className="text-[10px] uppercase tracking-wider text-on-surface-variant font-medium">
                        Settled Amount
                      </span>
                      <div className="text-2xl font-bold tracking-tight text-on-surface">
                        $216.00
                      </div>
                      <div className="inline-flex items-center gap-1 text-on-surface-variant text-xs font-medium mt-0.5">
                        <CheckCircle2 className="size-3.5 text-secondary" />
                        <span>Escrow Released</span>
                      </div>
                    </div>

                    <div className="w-full sm:w-auto">
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => navigate('/bookings/64110')}
                        rightIcon={<ExternalLink className="size-3.5" />}
                      >
                        View Receipt & Details
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* VIEW: Skeleton State */}
      {viewMode === 'skeleton' && (
        <div className="space-y-4 animate-pulse">
          <div className="h-10 w-full bg-surface-container rounded-xl" />
          {[1, 2].map((i) => (
            <Card key={i} className="border border-outline-variant/30 bg-surface-container-lowest p-6 flex flex-col lg:flex-row gap-6">
              <div className="size-16 rounded-2xl bg-surface-container" />
              <div className="flex-1 space-y-3">
                <div className="h-5 w-1/4 bg-surface-container rounded" />
                <div className="h-7 w-3/4 bg-surface-container rounded" />
                <div className="h-4 w-1/2 bg-surface-container rounded" />
              </div>
              <div className="w-full lg:w-48 space-y-3 justify-between flex flex-col">
                <div className="h-8 w-full bg-surface-container rounded" />
                <div className="h-10 w-full bg-surface-container rounded-xl" />
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* VIEW: Simulated API Error State */}
      {viewMode === 'error' && (
        <Card className="flex flex-col items-center justify-center text-center p-8 sm:p-12 bg-surface-container-lowest border border-error-container rounded-2xl min-h-[380px] space-y-4">
          <div className="size-16 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
            <AlertTriangle className="size-8" aria-hidden />
          </div>

          <div className="max-w-md space-y-2">
            <h3 className="text-xl sm:text-2xl font-bold text-on-surface">
              Unable to Retrieve Bookings
            </h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              The customer bookings collection endpoint is currently pending backend integration (HTTP
              502 Service Unavailable).
            </p>
            <div className="bg-surface-container p-2.5 rounded-lg font-mono text-xs text-on-surface-variant text-left">
              <code>GET /api/v1/customers/bookings -&gt; 502 Service Unavailable</code>
            </div>
          </div>

          <Button
            variant="primary"
            leftIcon={<RefreshCw className="size-4" />}
            onClick={() => setViewMode('honest')}
          >
            Retry Connection
          </Button>
        </Card>
      )}

      {/* Guild Trust Guarantee Footer Card (Matching Stitch code.html) */}
      <Card className="border border-outline-variant/30 bg-surface-container-low p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="size-12 rounded-xl bg-secondary-container text-primary-container flex items-center justify-center shrink-0">
            <ShieldCheck className="size-6" />
          </div>
          <div>
            <h4 className="font-semibold text-base text-on-surface">
              FUSION Guild Guarantee Protected
            </h4>
            <p className="text-xs text-on-surface-variant">
              Every booking includes platform escrow deposit security and neutral master artisan
              dispute resolution.
            </p>
          </div>
        </div>
        <Link
          to="/workers"
          className="text-xs font-semibold text-primary-container hover:underline shrink-0"
        >
          Find a Craftsperson &rarr;
        </Link>
      </Card>
    </div>
  )
}
