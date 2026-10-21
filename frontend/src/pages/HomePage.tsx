import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Droplets,
  Hammer,
  Handshake,
  Info,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { SkillCategory, WorkerResponse } from '@/api/types'
import { listWorkers } from '@/api/workers'
import { useAuth } from '@/auth/AuthContext'
import { ROLE_HOME } from '@/components/layout/navConfig'
import { formatMoney } from '@/lib/format'
import { SKILL_LABEL } from '@/lib/labels'

/* ── Service Categories ──────────────────────────────────────────────────────── */
interface CategoryItem {
  key: SkillCategory
  icon: LucideIcon
  title: string
  blurb: string
  fromRate: string
}

const CATEGORIES: CategoryItem[] = [
  {
    key: 'ELECTRICIAN',
    icon: Zap,
    title: 'Electrician',
    blurb: 'Breaker panel upgrades, EV charger installation, full architectural rewiring, and lighting circuits.',
    fromRate: 'From $75/hr',
  },
  {
    key: 'PLUMBER',
    icon: Droplets,
    title: 'Plumber',
    blurb: 'Fixture swaps, tankless water heaters, copper repiping, emergency drain cleanouts, and pressure regulators.',
    fromRate: 'From $70/hr',
  },
  {
    key: 'CARPENTER',
    icon: Hammer,
    title: 'Carpenter',
    blurb: 'Built-in cabinetry, deck construction, trim finishings, architectural framing, and bespoke wood restoration.',
    fromRate: 'From $80/hr',
  },
  {
    key: 'CLEANING',
    icon: Sparkles,
    title: 'Cleaning',
    blurb: 'Post-construction dust containment, move-out turnovers, routine residential upkeep, and high-spec detailing.',
    fromRate: 'From $45/hr',
  },
]

/* ── How FUSION Works Steps ─────────────────────────────────────────────────── */
const HOW_IT_WORKS = [
  {
    num: '01',
    title: 'Find a worker',
    text: 'Search by trade, compare transparent hourly rates, and review past completed scopes without paywalled phone numbers.',
    badge: 'Transparent rate cards',
    icon: Search,
  },
  {
    num: '02',
    title: 'Agree on booking details',
    text: 'Establish scope, target date, and milestone breakdown directly before work begins. No unexpected add-on surprises.',
    badge: 'Clear scope specifications',
    icon: CheckCircle2,
  },
  {
    num: '03',
    title: 'Track job & payment status',
    text: 'Follow milestones in real-time. Payments are held securely in escrow and disbursed only when verified milestones are approved.',
    badge: 'Milestone-based release',
    icon: Lock,
  },
]

/* ── Escrow Workflow Phases ─────────────────────────────────────────────────── */
const ESCROW_PHASES = [
  {
    phase: 1,
    title: 'Customer Commits Funds',
    text: 'Project deposit or milestone tranche is deposited into isolated platform escrow before tool arrival.',
    icon: Wallet,
  },
  {
    phase: 2,
    title: 'Worker Completes Milestone',
    text: 'Work proceeds with confidence. Contractor submits progress photos and task completion logs in-app.',
    icon: Wrench,
  },
  {
    phase: 3,
    title: 'Mutual Sign-off',
    text: 'Customer inspects on-site execution against agreed specifications and issues platform confirmation.',
    icon: Handshake,
  },
  {
    phase: 4,
    title: 'Escrow Release',
    text: 'Funds are instantly disbursed to worker bank account. No chasing late invoices or payment disputes.',
    icon: CheckCircle2,
  },
]

/* ── Curated Showcase Profiles (Stitch Design Reference) ─────────────────────── */
const SHOWCASE_PROFILES = [
  {
    name: 'Marcus Vance',
    role: 'Licensed Electrician',
    location: 'Portland, OR (Eastside)',
    rate: '$78/hr',
    availability: 'Available this week',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDr7MRwP3QZMvXI_DRB23xNn6O4wjeAW-nYd8xijhwmAEUpHdPeWGzMtUtCANaKVhnvYDwlH7zSARJ6q0KqmsSkrdj2zcP2e6Vl7_Bio3OWu939rIOPwBjF_RZYtP7lOY4k_1tOYfQLydgErbwdZgzwmiUTenK1wjRpPzJ4vyWWNy-gfYQCafYXhwO3Y26pZL0qdZovQmDCKMItjt4yjo_dKkj0k7pNg0TK4O1Q-No3bZ-5KNmzrnu8Yw',
    alt: 'Portrait of Marcus Vance, licensed electrician',
  },
  {
    name: 'Julian Chen',
    role: 'Master Carpenter',
    location: 'Beaverton & West Metro',
    rate: '$85/hr',
    availability: 'Available Friday',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDQgI1GkS1gdMU_c8of0L7XvQeN4R-bUEVyNIIvceU8rbjGIRgdSSEuWSw8Af23QaBzyffyMK1k2PHT8C-H5Gqiny2pLL5kCMvHBcGOh8kly8DJ2KaH7qXV6OxYSGCx5gVwWoR_anQJp39SMpuLH3qRgas_dhMPxAdUA6XoiuUrdb58eNomrHwhW-TLZYwrqstvScqByPq-YqU_ap9gR4lgqT8ze0N5I-70n9-b-FmPPGq-CNbhzedUjQ',
    alt: 'Portrait of Julian Chen, master carpenter',
  },
  {
    name: 'Sarah Lindqvist',
    role: 'Residential Plumber',
    location: 'Portland Central & SE',
    rate: '$72/hr',
    availability: 'Next: Monday',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCJvv29buNCPDXWgAAi8dQs1ZdUTVJcrHK6l9f_G8bf78r1LudkaAhMnVuGaMJhS3hsn82t7EhVEHiKiVpWKBN1it0SdNhHwb12Mya3xcZwu80-7gdUnjtvTMkfhByMKmW9IESaK8LNv8t53Xq6hQoPtpC6bAZkAyDf9j15sBQTLbllR-4lCOeiZ4trMiQWms5f8PNmHDpudS_mhrcVwX3GDc7ImzxsY9Php-pIXstDMQbFaIBmOSOb9w',
    alt: 'Portrait of Sarah Lindqvist, residential plumber',
  },
  {
    name: 'Teresa Gomez',
    role: 'Deep Clean Specialist',
    location: 'Lake Oswego & Tigard',
    rate: '$45/hr',
    availability: 'Available this week',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAjJsshK8o-OHwKCKPSJWcTe4YGYLMiANbRRXtJ0lMe7kE8UDi0LRwVAlKpW81m8n4OMMrHdfPLsRTdvW1MQwdYXd5cyR3WaUv5UhELIaq9Kg9xGy4hKJXAH-7LkUs1rc3ZzY8K6RomH4z1TYMeSSN7GC4GVqMb_nI0dfgBF-cjRLZ3dkZgGUqaP9ZTBCNAX-ibVDQ5dJgymEOBK-NaGDrz_OTj9oQ9zo40xSKvjQJTbR2NWGCAzU4I6w',
    alt: 'Portrait of Teresa Gomez, deep clean specialist',
  },
]

/* ── Suggested Searches in Autocomplete ─────────────────────────────────────── */
const TRADE_SUGGESTIONS = [
  { trade: 'Cabinetry & Custom Joinery', category: 'Carpentry' },
  { trade: 'Residential Panel Upgrade', category: 'Electrical' },
  { trade: 'Copper & PEX Repiping', category: 'Plumbing' },
  { trade: 'Deep Post-Renovation Cleaning', category: 'Cleaning' },
]

export function HomePage() {
  const { session } = useAuth()
  const navigate = useNavigate()

  /* Hero search console states */
  const [tradeSearch, setTradeSearch] = useState('')
  const [locationSearch, setLocationSearch] = useState('Portland, OR & surrounding')
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  /* Worker section tab simulation state matching Stitch */
  const [workerViewState, setWorkerViewState] = useState<'active' | 'skeleton' | 'empty' | 'error'>('active')

  /* Real worker data (loaded when user is authenticated) */
  const [liveWorkers, setLiveWorkers] = useState<WorkerResponse[] | null>(null)
  const [loadingLiveWorkers, setLoadingLiveWorkers] = useState(false)

  useEffect(() => {
    if (!session) return
    const controller = new AbortController()
    setLoadingLiveWorkers(true)

    listWorkers(controller.signal)
      .then((data) => {
        setLiveWorkers(data.slice(0, 4))
      })
      .catch(() => {
        setLiveWorkers(null)
      })
      .finally(() => {
        setLoadingLiveWorkers(false)
      })

    return () => controller.abort()
  }, [session])

  /* Close dropdown on click outside */
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault()
    navigate('/workers')
  }

  function handleSelectTrade(tradeName: string) {
    setTradeSearch(tradeName)
    setShowDropdown(false)
  }

  return (
    <div className="flex flex-col w-full bg-surface text-on-surface">
      {/* ── 1. Hero Section ─────────────────────────────────────────────────── */}
      <section className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 lg:pt-14 pb-12 sm:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Column: Heading, Copy & Dual Search Box */}
          <div className="lg:col-span-7 flex flex-col gap-6 sm:gap-8">
            <div className="flex flex-col gap-3 items-start">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-secondary-container text-on-secondary-fixed-variant rounded-full text-xs sm:text-sm font-semibold">
                <span className="w-2 h-2 rounded-full bg-primary-container"></span>
                <span>Trusted help for everyday work</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-on-surface tracking-tight leading-[1.12]">
                Find the right skilled worker for every job.
              </h1>
              <p className="text-base sm:text-lg text-on-surface-variant max-w-[560px] leading-relaxed">
                Discover qualified local professionals, compare upfront rates, and book service milestones with
                transparent platform escrow workflows.
              </p>
            </div>

            {/* Dual Search Console */}
            <div className="bg-surface-container-lowest p-3 sm:p-4 rounded-2xl shadow-md border border-outline-variant/30 flex flex-col gap-3">
              <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                {/* Trade Keyword / Autocomplete */}
                <div ref={dropdownRef} className="md:col-span-5 relative flex items-center px-4 py-2.5 bg-surface-container-low rounded-xl">
                  <Wrench className="size-5 text-secondary mr-2.5 shrink-0" aria-hidden />
                  <div className="flex flex-col w-full min-w-0">
                    <label htmlFor="trade-search" className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                      Trade or Specialty
                    </label>
                    <input
                      id="trade-search"
                      type="text"
                      autoComplete="off"
                      value={tradeSearch}
                      onChange={(e) => {
                        setTradeSearch(e.target.value)
                        setShowDropdown(true)
                      }}
                      onFocus={() => setShowDropdown(true)}
                      placeholder="e.g. Master Carpenter, Rewiring"
                      className="bg-transparent text-sm font-medium text-on-surface placeholder:text-outline focus:outline-none w-full"
                    />
                  </div>

                  {/* Dropdown Suggestions */}
                  {showDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/40 z-30 p-1.5 flex flex-col gap-0.5">
                      {TRADE_SUGGESTIONS.map((item) => (
                        <button
                          key={item.trade}
                          type="button"
                          onClick={() => handleSelectTrade(item.trade)}
                          className="w-full text-left px-3.5 py-2.5 rounded-lg hover:bg-surface-container text-sm text-on-surface flex items-center justify-between transition-colors"
                        >
                          <span className="font-medium truncate">{item.trade}</span>
                          <span className="text-xs text-on-surface-variant ml-2 shrink-0">{item.category}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Location Input */}
                <div className="md:col-span-4 flex items-center px-4 py-2.5 bg-surface-container-low rounded-xl">
                  <MapPin className="size-5 text-secondary mr-2.5 shrink-0" aria-hidden />
                  <div className="flex flex-col w-full min-w-0">
                    <label htmlFor="location-search" className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                      Location
                    </label>
                    <input
                      id="location-search"
                      type="text"
                      value={locationSearch}
                      onChange={(e) => setLocationSearch(e.target.value)}
                      placeholder="City, state or region"
                      className="bg-transparent text-sm font-medium text-on-surface focus:outline-none w-full truncate"
                    />
                  </div>
                </div>

                {/* Submit Action */}
                <div className="md:col-span-3">
                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 bg-primary-container text-on-primary font-semibold text-sm px-5 py-3.5 rounded-xl hover:bg-primary transition-colors shadow-xs"
                  >
                    <span>Find Workers</span>
                    <ArrowRight className="size-4" aria-hidden />
                  </button>
                </div>
              </form>

              {/* Assisted Search Link */}
              <div className="px-1 pt-1 flex items-center gap-2">
                <Info className="size-4 text-secondary shrink-0" aria-hidden />
                <span className="text-xs text-on-surface-variant">Need guidance?</span>
                <Link
                  to={session ? '/find-help' : '/login'}
                  className="text-xs text-primary-container hover:text-primary underline font-semibold transition-colors"
                >
                  Try Find Help for smart project matching
                </Link>
              </div>
            </div>

            {/* Trust Badges Under Search */}
            <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-on-surface-variant text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-primary-container" aria-hidden />
                <span className="font-semibold">Milestone Escrow Workflow</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-5 text-primary-container" aria-hidden />
                <span className="font-semibold">Verified Trade Certifications</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="size-5 text-primary-container" aria-hidden />
                <span className="font-semibold">Clear Upfront Rates</span>
              </div>
            </div>
          </div>

          {/* Right Column: Hero Visual Asset */}
          <div className="lg:col-span-5 relative">
            <div className="relative w-full h-[380px] sm:h-[460px] lg:h-[480px] rounded-2xl overflow-hidden shadow-xl bg-surface-container border border-outline-variant/30">
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAkXk8hZ2cAlSA117lLlINedJTK3Px3BcnYODdLbIzoKzNX19x1m3cPqGRTVYcUZToRQ0kSfpJjOyewiVBiikJne6dKk3OZNJCUAlp4pvfZCTYTbzMjAqozzHZoqiRFSV6XUeYpcyYofH_bhH-NQ7Saa-dyCQk1wKnxiV5qviZRQ2KPah9ZXx78tcJwtjF3hs60boGKBlBX1N1E4_uYBAzui64NU1fP0aNP2B3hIKVuAFcfLtIDu4fQKg"
                alt="Documentary photograph of a craftsman carpenter working with hand planes in a sunlit timber workshop"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-primary/20 to-transparent"></div>

              {/* Floating Specialty Tag */}
              <div className="absolute top-4 left-4 bg-surface-container-lowest/90 backdrop-blur-md px-3.5 py-1.5 rounded-full shadow-md flex items-center gap-2 border border-outline-variant/30">
                <span className="w-2 h-2 rounded-full bg-primary-container"></span>
                <span className="text-xs font-semibold text-on-surface">Specialty Trade: Carpentry & Joinery</span>
              </div>

              {/* Bottom Card Overlay */}
              <div className="absolute bottom-4 left-4 right-4 bg-surface-container-lowest/95 backdrop-blur-md p-4 rounded-xl shadow-md border border-outline-variant/30 flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold">
                    Guild Artisan Studio
                  </span>
                  <span className="text-sm sm:text-base font-bold text-on-surface">Standardized Milestones</span>
                </div>
                <div className="px-3 py-1 bg-secondary-container rounded-lg text-xs font-semibold text-on-secondary-fixed-variant">
                  Escrow-Protected
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. Popular Categories ───────────────────────────────────────────── */}
      <section className="w-full bg-surface-container-low py-14 sm:py-16 border-y border-outline-variant/20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs uppercase tracking-wider text-secondary font-semibold">Browse by discipline</span>
              <h2 className="text-2xl sm:text-3xl font-bold text-on-surface">What can we help you with?</h2>
              <p className="text-sm sm:text-base text-on-surface-variant">
                Direct access to verified tradespeople with standardized scopes and transparent rates.
              </p>
            </div>
            <Link
              to="/workers"
              className="text-sm font-semibold text-primary-container hover:text-primary flex items-center gap-1.5 self-start sm:self-auto transition-colors"
            >
              <span>See all specialties</span>
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CATEGORIES.map(({ key, icon: Icon, title, blurb, fromRate }) => (
              <div
                key={key}
                className="bg-surface-container-lowest p-6 rounded-2xl shadow-xs hover:shadow-md transition-all flex flex-col justify-between group border border-outline-variant/30"
              >
                <div className="flex flex-col gap-4">
                  <div className="w-12 h-12 rounded-xl bg-secondary-container flex items-center justify-center text-primary-container group-hover:bg-primary-container group-hover:text-on-primary transition-colors">
                    <Icon className="size-6" aria-hidden />
                  </div>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-lg font-bold text-on-surface">{title}</h3>
                    <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">{blurb}</p>
                  </div>
                </div>
                <div className="pt-6 mt-2 flex items-center justify-between border-t border-outline-variant/20">
                  <span className="text-xs font-semibold text-secondary">{fromRate}</span>
                  <Link
                    to="/workers"
                    className="text-xs sm:text-sm font-semibold text-primary-container group-hover:text-primary flex items-center gap-1 transition-colors"
                  >
                    <span>Find {title.toLowerCase()}s</span>
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 3. Featured Skilled Professionals with State Switcher ────────────── */}
      <section className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col gap-8">
          {/* Header & Interactive Preview State Switcher */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs uppercase tracking-wider text-secondary font-semibold">Verified Local Craft</span>
              <h2 className="text-2xl sm:text-3xl font-bold text-on-surface">Find skilled professionals</h2>
              <p className="text-sm sm:text-base text-on-surface-variant">
                Direct worker profiles with upfront rates and verifiable completed platform jobs.
              </p>
            </div>

            {/* Tab Bar Preview Switcher */}
            <div className="flex items-center gap-1 bg-surface-container p-1 rounded-xl self-start md:self-auto border border-outline-variant/30">
              <button
                type="button"
                onClick={() => setWorkerViewState('active')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  workerViewState === 'active'
                    ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Active Workers (4)
              </button>
              <button
                type="button"
                onClick={() => setWorkerViewState('skeleton')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  workerViewState === 'skeleton'
                    ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Loading Skeleton
              </button>
              <button
                type="button"
                onClick={() => setWorkerViewState('empty')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  workerViewState === 'empty'
                    ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Empty State
              </button>
              <button
                type="button"
                onClick={() => setWorkerViewState('error')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  workerViewState === 'error'
                    ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Error State
              </button>
            </div>
          </div>

          {/* State 1: Active Workers Grid (or loading state) */}
          {((workerViewState === 'active' && loadingLiveWorkers) || workerViewState === 'skeleton') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-surface-container-lowest rounded-2xl p-6 flex flex-col gap-4 border border-outline-variant/30">
                  <div className="flex items-center justify-between">
                    <div className="w-14 h-14 rounded-full bg-surface-container-high"></div>
                    <div className="w-24 h-6 rounded-full bg-surface-container-high"></div>
                  </div>
                  <div className="space-y-2">
                    <div className="w-3/4 h-5 rounded bg-surface-container-high"></div>
                    <div className="w-1/2 h-4 rounded bg-surface-container-high"></div>
                    <div className="w-2/3 h-4 rounded bg-surface-container-high"></div>
                  </div>
                  <div className="h-12 rounded-xl bg-surface-container-high"></div>
                  <div className="h-10 rounded-xl bg-surface-container-high"></div>
                </div>
              ))}
            </div>
          )}

          {workerViewState === 'active' && !loadingLiveWorkers && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {/* If authenticated and live workers exist, render real database workers */}
              {session && liveWorkers && liveWorkers.length > 0
                ? liveWorkers.map((worker) => (
                    <div
                      key={worker.id}
                      className="bg-surface-container-lowest rounded-2xl p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between border border-outline-variant/30"
                    >
                      <div className="flex flex-col gap-4">
                        <div className="flex items-start justify-between">
                          <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-secondary-container text-primary-container font-bold text-base">
                            {worker.fullName
                              ? worker.fullName
                                  .split(' ')
                                  .slice(0, 2)
                                  .map((n) => n[0])
                                  .join('')
                                  .toUpperCase()
                              : 'W'}
                          </div>
                          {worker.availabilityStatus && (
                            <span className="inline-flex items-center px-2.5 py-1 bg-secondary-container text-on-secondary-fixed-variant rounded-full text-xs font-semibold">
                              {worker.availabilityStatus === 'AVAILABLE' ? 'Available' : worker.availabilityStatus}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-base font-bold text-on-surface">{worker.fullName}</h4>
                            <CheckCircle2 className="size-4 text-primary-container" aria-hidden />
                          </div>
                          <div className="inline-flex self-start px-2 py-0.5 bg-surface-container rounded-md text-xs font-semibold text-primary-container">
                            {SKILL_LABEL[worker.skillCategory] ?? worker.skillCategory}
                          </div>
                          {worker.rating != null && (
                            <div className="flex items-center gap-1 text-on-surface-variant text-xs mt-1">
                              <Star className="size-3.5 text-amber-500 fill-amber-500 shrink-0" aria-hidden />
                              <span className="font-semibold text-on-surface">{worker.rating.toFixed(1)}</span>
                            </div>
                          )}
                          {worker.serviceArea && (
                            <div className="flex items-center gap-1 text-on-surface-variant text-xs mt-1">
                              <MapPin className="size-3.5 text-secondary shrink-0" aria-hidden />
                              <span className="truncate">{worker.serviceArea}</span>
                            </div>
                          )}
                        </div>

                        {/* Real Stats Bar from API */}
                        <div className="p-3 bg-surface-container-low rounded-xl flex items-center justify-between text-xs">
                          <div>
                            <span className="block text-[10px] text-secondary uppercase font-semibold">Rate</span>
                            <span className="text-sm font-bold text-on-surface">
                              {formatMoney(worker.hourlyRate)}
                              <span className="text-xs font-normal text-on-surface-variant">/hr</span>
                            </span>
                          </div>
                          {worker.experienceYears != null && (
                            <div className="text-right">
                              <span className="block text-[10px] text-secondary uppercase font-semibold">Experience</span>
                              <span className="text-sm font-bold text-on-surface">{worker.experienceYears} yrs</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-4 mt-2">
                        <Link
                          to={`/workers/${worker.id}`}
                          className="w-full block text-center py-2.5 px-4 bg-surface-container hover:bg-secondary-container text-on-surface hover:text-primary-container text-xs font-bold rounded-xl transition-colors"
                        >
                          View Profile
                        </Link>
                      </div>
                    </div>
                  ))
                : /* Design Showcase Profiles matching Stitch */
                  SHOWCASE_PROFILES.map((profile) => (
                    <div
                      key={profile.name}
                      className="bg-surface-container-lowest rounded-2xl p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between border border-outline-variant/30"
                    >
                      <div className="flex flex-col gap-4">
                        <div className="flex items-start justify-between">
                          <div className="relative w-14 h-14 rounded-full overflow-hidden bg-surface-container border border-outline-variant/30">
                            <img src={profile.image} alt={profile.alt} className="w-full h-full object-cover" />
                          </div>
                          <span className="inline-flex items-center px-2.5 py-1 bg-secondary-container text-on-secondary-fixed-variant rounded-full text-xs font-semibold">
                            {profile.availability}
                          </span>
                        </div>

                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-base font-bold text-on-surface">{profile.name}</h4>
                            <CheckCircle2 className="size-4 text-primary-container" aria-hidden />
                          </div>
                          <div className="inline-flex self-start px-2 py-0.5 bg-surface-container rounded-md text-xs font-semibold text-primary-container">
                            {profile.role}
                          </div>
                          <div className="flex items-center gap-1 text-on-surface-variant text-xs mt-1">
                            <MapPin className="size-3.5 text-secondary shrink-0" aria-hidden />
                            <span>{profile.location}</span>
                          </div>
                        </div>

                        {/* Stats Bar */}
                        <div className="p-3 bg-surface-container-low rounded-xl flex items-center justify-between text-xs">
                          <div>
                            <span className="block text-[10px] text-secondary uppercase font-semibold">Rate</span>
                            <span className="text-sm font-bold text-on-surface">
                              {profile.rate}
                              <span className="text-xs font-normal text-on-surface-variant">/hr</span>
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="block text-[10px] text-secondary uppercase font-semibold">Status</span>
                            <span className="text-sm font-bold text-on-surface">Guild Verified</span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 mt-2">
                        <Link
                          to="/workers"
                          className="w-full block text-center py-2.5 px-4 bg-surface-container hover:bg-secondary-container text-on-surface hover:text-primary-container text-xs font-bold rounded-xl transition-colors"
                        >
                          View in Directory
                        </Link>
                      </div>
                    </div>
                  ))}
            </div>
          )}

          {/* State 3: Empty State */}
          {workerViewState === 'empty' && (
            <div className="flex flex-col items-center justify-center p-8 bg-surface-container-lowest rounded-2xl text-center gap-4 py-16 border border-outline-variant/30">
              <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-secondary">
                <Search className="size-8" aria-hidden />
              </div>
              <div className="flex flex-col gap-1 max-w-[420px]">
                <h4 className="text-lg font-bold text-on-surface">No workers available for this trade filter</h4>
                <p className="text-sm text-on-surface-variant">
                  Try expanding your service area radius or explore related skilled trades available in Portland Metro.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWorkerViewState('active')}
                className="px-6 py-2.5 bg-primary-container text-on-primary text-xs font-semibold rounded-xl hover:bg-primary transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          )}

          {/* State 4: Error State */}
          {workerViewState === 'error' && (
            <div className="flex flex-col items-center justify-center p-8 bg-error-container text-on-error-container rounded-2xl text-center gap-4 py-16">
              <Info className="size-9 text-error" aria-hidden />
              <div className="flex flex-col gap-1 max-w-[420px]">
                <h4 className="text-lg font-bold text-on-error-container">Unable to load worker profiles</h4>
                <p className="text-sm">We couldn't synchronize current worker schedules with our guild registry. Please refresh or try again.</p>
              </div>
              <button
                type="button"
                onClick={() => setWorkerViewState('active')}
                className="px-6 py-2.5 bg-on-error-container text-surface-container-lowest text-xs font-semibold rounded-xl hover:opacity-90 transition-opacity"
              >
                Retry Registry Sync
              </button>
            </div>
          )}

          {/* Footer CTA for Section */}
          <div className="flex justify-center pt-2">
            <Link
              to="/workers"
              className="px-8 py-3 bg-surface-container-lowest text-on-surface hover:bg-surface-container text-sm font-bold rounded-xl shadow-xs transition-colors flex items-center gap-2 border border-outline-variant/30"
            >
              <span>Explore all workers</span>
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* ── 4. How FUSION Works (3 Concise Steps) ───────────────────────────── */}
      <section className="w-full bg-surface-container-low py-14 sm:py-16 border-y border-outline-variant/20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10">
          <div className="flex flex-col items-center text-center gap-2 max-w-[640px] mx-auto">
            <span className="text-xs uppercase tracking-wider text-secondary font-semibold">The FUSION Protocol</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-on-surface">Simple, dependable steps</h2>
            <p className="text-sm sm:text-base text-on-surface-variant">
              Built for homeowners and independent trades who value craftsmanship, direct communication, and financial clarity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((step) => (
              <div
                key={step.num}
                className="bg-surface-container-lowest p-8 rounded-2xl shadow-xs flex flex-col gap-4 relative overflow-hidden border border-outline-variant/30"
              >
                <div className="text-3xl sm:text-4xl font-extrabold text-secondary-container select-none">
                  {step.num}
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-lg font-bold text-on-surface">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">{step.text}</p>
                </div>
                <div className="mt-auto pt-4 flex items-center gap-2 text-primary-container text-xs font-semibold">
                  <step.icon className="size-4" aria-hidden />
                  <span>{step.badge}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 5. Platform Escrow & Trust Section ──────────────────────────────── */}
      <section className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="bg-secondary-container/40 p-6 sm:p-10 lg:p-12 rounded-3xl flex flex-col gap-10 border border-outline-variant/30">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col gap-2 max-w-[620px]">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-surface-container-lowest text-primary-container rounded-full text-xs font-semibold self-start shadow-xs">
                <ShieldCheck className="size-4" aria-hidden />
                <span>Platform Escrow Infrastructure</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-on-surface">
                How Milestone Escrow Protects Your Project
              </h2>
              <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
                FUSION provides a structured milestone escrow workflow designed to align expectations. Funds are held
                in neutral escrow until both customer and worker verify completion.
              </p>
            </div>

            {/* Note Card */}
            <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-2xl shadow-xs max-w-[420px] flex items-start gap-3 border border-outline-variant/30">
              <Info className="size-5 text-secondary shrink-0 mt-0.5" aria-hidden />
              <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                <strong className="text-on-surface">Platform Note:</strong> Escrow is presented as a supported,
                disciplined platform workflow, not an unconditional insurance guarantee. Both parties agree on
                milestones prior to funding.
              </p>
            </div>
          </div>

          {/* 4-Step Milestone Track */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ESCROW_PHASES.map(({ phase, title, text, icon: Icon }) => (
              <div
                key={phase}
                className="bg-surface-container-lowest p-5 rounded-xl shadow-xs flex flex-col gap-3 border border-outline-variant/30"
              >
                <div className="flex items-center justify-between">
                  <span className="size-7 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-xs font-bold">
                    {phase}
                  </span>
                  <Icon className="size-5 text-secondary" aria-hidden />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-on-surface">{title}</h4>
                  <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 6. Conversion Banner ────────────────────────────────────────────── */}
      <section className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pb-14 sm:pb-16">
        <div className="w-full bg-primary-container text-on-primary p-8 sm:p-12 lg:p-14 rounded-3xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-8 relative overflow-hidden">
          {/* Ambient Decorative Graphic */}
          <div className="absolute -right-16 -bottom-16 w-64 h-64 rounded-full bg-primary/40 pointer-events-none"></div>

          <div className="flex flex-col gap-2 max-w-[620px] relative z-10">
            <span className="text-xs uppercase tracking-wider text-primary-fixed-dim font-semibold">Start Today</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-on-primary tracking-tight">
              Ready to get work done?
            </h2>
            <p className="text-sm sm:text-base text-on-primary-container leading-relaxed">
              Whether you need a licensed tradesperson for an upcoming remodel or you are a skilled worker seeking
              dependable milestone bookings.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 relative z-10 shrink-0">
            <Link
              to="/workers"
              className="px-6 py-3.5 bg-surface text-primary-container hover:bg-surface-container-lowest font-bold text-sm rounded-xl shadow-md transition-all text-center"
            >
              Find Workers
            </Link>
            <Link
              to={session ? ROLE_HOME[session.role] : '/register'}
              className="px-6 py-3.5 bg-secondary-container/20 hover:bg-primary/50 text-on-primary font-semibold text-sm rounded-xl transition-all text-center"
            >
              {session ? 'Go to Dashboard' : 'Register as a Worker'}
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

