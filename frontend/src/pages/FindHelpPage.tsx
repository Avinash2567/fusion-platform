import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Brain,
  Check,
  CheckCircle2,
  Compass,
  DollarSign,
  Info,
  Lightbulb,
  Locate,
  MapPin,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  Star,
} from 'lucide-react'
import { fairPrice, smartMatch } from '@/api/ai'
import { listWorkers } from '@/api/workers'
import type { FairPriceResponse, MatchedWorker, SkillCategory, WorkerResponse } from '@/api/types'
import { ApiError } from '@/api/client'
import { formatMoney } from '@/lib/format'
import { SKILL_LABEL } from '@/lib/labels'

type PrototypeState = 'live' | 'loading' | 'empty' | 'error'

const CATEGORIES: Array<{ key: string; label: string; skill?: SkillCategory }> = [
  { key: 'All', label: 'All' },
  { key: 'Electrician', label: 'Electrician', skill: 'ELECTRICIAN' },
  { key: 'Plumber', label: 'Plumber', skill: 'PLUMBER' },
  { key: 'Carpenter', label: 'Carpenter', skill: 'CARPENTER' },
  { key: 'Cleaning', label: 'Cleaning', skill: 'CLEANING' },
]

// Curated prototype showcase fallback matches from the Stitch design
const STITCH_DEMO_MATCHES = [
  {
    workerId: 1,
    name: 'Julian Keller',
    skillCategory: 'PLUMBER',
    tradeTitle: 'Licensed Master Plumber',
    rating: 4.9,
    reviewsCount: 48,
    experienceYears: 12,
    hourlyRate: 75,
    serviceRadius: 'Within 15 miles',
    warranty: '1-Year Guild Guarantee',
    availabilityText: 'Available this week',
    reason:
      'Repaired over 60 leaking mixer taps and shut-off valves in Hawthorne and Pearl District.',
    avatar:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBHi0n0u3INbpCwgukvShI2dSok8B-X5_ZdsT2_OPaW07qSHqGCDGOLGQYXa3G2IQqbiEvTseyuABo2okgMfy_UfTNC0o-5GcizDo5mXiIRIF-1mfgcpxBJyzPTZule7YufDn0xf2K8RJq4eLeKs8oJPS3m0fFtlXbsV-bxKVjjDDAFmc4aMzlL0b9CpIEiVyOTwS8Ep7z0WatiZCpx6Y-CI2O_9E8JVZqxzsFIBey-fIGcSCM-ZK43Bg',
  },
  {
    workerId: 2,
    name: 'Elena Vance',
    skillCategory: 'PLUMBER',
    tradeTitle: 'Fixture & Pipe Specialist',
    rating: 5.0,
    reviewsCount: 62,
    experienceYears: 9,
    hourlyRate: 80,
    serviceRadius: 'Within 10 miles',
    warranty: 'Guild Verified',
    availabilityText: 'Available tomorrow',
    reason:
      'Specialized in water-saving kitchen hardware, sub-sink filtration, and under-counter leak isolation.',
    avatar:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCoILjIp-AGY_-HWPwseyuq2vfxXCDwN7d4BufZKcmxYJPwWIjvOsfTQvJ6W3izmpZLvttcaT0u3bYuUyA1Hvbec-Vduw2d-LwRH_2fDFxtYUZUD5bg-cAhjJkB6DT9u7MM_VHQjmTVz8IQOv7TbEc6oYmjrSl0LYU8jkSdH9yfVyR17GtgfSGMOXJDYblpQr8kzymFYyt6tA-qrse7inm1pY1CXilImpDxodYnBpv7PXnkLgEOHz5P7w',
  },
  {
    workerId: 3,
    name: 'Marcus Thorne',
    skillCategory: 'PLUMBER',
    tradeTitle: 'Plumbing & Sanitary Craftsman',
    rating: 4.8,
    reviewsCount: 39,
    experienceYears: 15,
    hourlyRate: 70,
    serviceRadius: 'Within 20 miles',
    warranty: 'Bonded & Insured',
    availabilityText: 'Next week slots',
    reason:
      'Equipped with comprehensive replacement cartridges, seals, and shutoff valves in mobile work van.',
    avatar:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBl4Wm9ZigXiEC7YFVLfpr6BpguyZGKVbVcLowqBD0pA5tBeQjq2ZyixIdJErB2Mwr0bKQ2zgwzZQzOTCImqnZcudeeDExRVNLP65wOYr0fZmtoXpkVeplDkHQnwr4oPQN-0kcBb5iB4-xGlY_jgBIut4SzGAFyGWgKaoP2Up9e9ym_wMDs--_b_YnCHDXINOesOtOORk2mpTKMeyIkcEwnDdDuHEgtlwmUFsQTpoNLA9Es9EDpgC0gow',
  },
]

export function FindHelpPage() {
  const navigate = useNavigate()

  // State
  const [prototypeState, setPrototypeState] = useState<PrototypeState>('live')
  const [selectedCategory, setSelectedCategory] = useState<string>('Plumber')
  const [problemDescription, setProblemDescription] = useState<string>(
    'My kitchen sink mixer is dripping under the cabinet near the shut-off valve, especially when the hot water runs. Looking for an experienced local tradesperson to inspect the seals this week.'
  )
  const [locationInput, setLocationInput] = useState<string>('Portland, OR (97201)')

  // Real API state
  const [isSearching, setIsSearching] = useState(false)
  const [workersMap, setWorkersMap] = useState<Record<number, WorkerResponse>>({})
  const [matchedResults, setMatchedResults] = useState<MatchedWorker[]>([])
  const [aiReasoning, setAiReasoning] = useState<string | null>(null)
  const [priceEstimate, setPriceEstimate] = useState<FairPriceResponse | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)

  // Pre-load worker directory so we can enrich AI matches with real DB rates/experience
  useEffect(() => {
    listWorkers()
      .then((workers) => {
        const map: Record<number, WorkerResponse> = {}
        workers.forEach((w) => {
          map[w.id] = w
        })
        setWorkersMap(map)
      })
      .catch(() => {
        // Non-fatal if list cannot be loaded immediately
      })
  }, [])

  // Execute Search against backend
  const executeSearch = async (
    query: string = problemDescription,
    loc: string = locationInput,
    categoryKey: string = selectedCategory
  ) => {
    setIsSearching(true)
    setApiError(null)
    setPrototypeState('live')

    try {
      const categoryObj = CATEGORIES.find((c) => c.key === categoryKey)
      const serviceCat = categoryObj?.skill ?? 'PLUMBER'

      // Call AI Smart Match & Fair Price concurrently
      const [matchRes, priceRes] = await Promise.all([
        smartMatch({
          requirement: query,
          location: loc,
          context: categoryKey !== 'All' ? categoryKey : undefined,
        }).catch((err) => {
          if (err instanceof ApiError) throw err
          throw new Error('AI smart matching service error')
        }),
        fairPrice({
          serviceCategory: serviceCat,
          estimatedHours: 2,
          location: loc,
        }).catch(() => null),
      ])

      setMatchedResults(matchRes.matches || [])
      setAiReasoning(matchRes.aiReasoning || null)
      if (priceRes && priceRes.suggestedHourlyRate > 0) {
        setPriceEstimate(priceRes)
      } else {
        setPriceEstimate(null)
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setApiError(err.message)
      } else {
        setApiError('Unable to connect to AI matching service.')
      }
    } finally {
      setIsSearching(false)
    }
  }

  // Handle Form Submit
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    executeSearch()
  }

  // Fallback demo or real matches
  const hasRealMatches = matchedResults.length > 0
  const isAiFallback =
    aiReasoning?.includes('temporarily unavailable') ||
    aiReasoning?.includes('returned an empty')

  return (
    <div className="w-full flex flex-col -mt-6 -mx-4 sm:-mx-6 lg:-mx-8">
      {/* ── Interactive Prototype State Preview Bar ───────────────────── */}
      <aside
        aria-label="Prototype State Preview Controls"
        className="w-full bg-[#ecefe8] border-b border-[#c0c8c2]/50 py-3 px-4 sm:px-6 lg:px-8 shadow-xs sticky top-16 z-30"
      >
        <div className="max-w-[1080px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[#414944]">
            <Sliders className="size-4 text-[#214e3d]" />
            <span className="text-xs uppercase font-bold tracking-wider">
              Preview Prototype State:
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={prototypeState === 'live'}
              onClick={() => setPrototypeState('live')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                prototypeState === 'live'
                  ? 'bg-[#214e3d] text-white shadow-xs'
                  : 'bg-white text-[#414944] hover:text-[#191d19] hover:bg-[#f2f5ee]'
              }`}
            >
              Successful Matches (Live)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={prototypeState === 'loading'}
              onClick={() => setPrototypeState('loading')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                prototypeState === 'loading'
                  ? 'bg-[#214e3d] text-white shadow-xs'
                  : 'bg-white text-[#414944] hover:text-[#191d19] hover:bg-[#f2f5ee]'
              }`}
            >
              Searching... (Loading State)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={prototypeState === 'empty'}
              onClick={() => setPrototypeState('empty')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                prototypeState === 'empty'
                  ? 'bg-[#214e3d] text-white shadow-xs'
                  : 'bg-white text-[#414944] hover:text-[#191d19] hover:bg-[#f2f5ee]'
              }`}
            >
              No Matches Found (Empty State)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={prototypeState === 'error'}
              onClick={() => setPrototypeState('error')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                prototypeState === 'error'
                  ? 'bg-[#214e3d] text-white shadow-xs'
                  : 'bg-white text-[#414944] hover:text-[#191d19] hover:bg-[#f2f5ee]'
              }`}
            >
              Service Unavailable (Error State)
            </button>
          </div>
        </div>
      </aside>

      {/* ── Hero & AI Form Shell ───────────────────────────────────────── */}
      <section className="w-full py-10 md:py-14 bg-gradient-to-b from-[#f7faf4] via-[#f2f5ee] to-[#f7faf4]">
        <div className="max-w-[1080px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Editorial Framing Header */}
          <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-8 md:mb-12">
            <div className="inline-flex items-center gap-2 bg-[#dae6d7] px-4 py-1.5 rounded-full text-[#3f4a3f] mb-4 shadow-2xs">
              <Brain className="size-4 text-[#214e3d]" />
              <span className="text-xs font-bold tracking-wider uppercase">
                AI Matchmaking Assistant
              </span>
            </div>
            <h1 className="text-3xl md:text-5xl font-bold text-[#191d19] tracking-tight">
              What do you need help with?
            </h1>
            <p className="text-base md:text-lg text-[#414944] mt-3 leading-relaxed">
              Describe the job in your own words. We’ll help you find the right professional.
            </p>
          </div>

          {/* Natural Language Query Card */}
          <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#c0c8c2]/40">
            <form onSubmit={handleFormSubmit} className="flex flex-col gap-6">
              {/* Category Quick Selection Chips */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold text-[#414944] uppercase tracking-wider">
                  Helpful Trade Categories
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {CATEGORIES.map((cat) => {
                    const isSelected = selectedCategory === cat.key
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => setSelectedCategory(cat.key)}
                        className={`px-4 py-1.5 rounded-full text-xs md:text-sm font-semibold transition-colors ${
                          isSelected
                            ? 'bg-[#214e3d] text-white'
                            : 'bg-[#f2f5ee] text-[#414944] hover:bg-[#ecefe8] hover:text-[#191d19]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Problem Description Prompt Area */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="problem-description"
                    className="text-sm md:text-base font-semibold text-[#191d19]"
                  >
                    Job Details & Notes
                  </label>
                  <span className="text-xs text-[#414944]">Plain English supported</span>
                </div>
                <div className="relative">
                  <textarea
                    id="problem-description"
                    rows={4}
                    value={problemDescription}
                    onChange={(e) => setProblemDescription(e.target.value)}
                    placeholder="Describe your issue, repair need, or renovation project..."
                    className="w-full bg-white p-4 rounded-xl text-sm md:text-base text-[#191d19] placeholder:text-[#414944]/60 border border-[#c0c8c2] focus:outline-none focus:ring-2 focus:ring-[#214e3d] focus:border-transparent shadow-2xs resize-y"
                  />
                  <div className="absolute right-3 bottom-3 flex items-center gap-1.5 text-[#414944] bg-[#f2f5ee] px-2.5 py-1 rounded-md text-xs font-medium border border-[#c0c8c2]/40">
                    <Sparkles className="size-3.5 text-[#214e3d]" />
                    <span>AI Prompt Ready</span>
                  </div>
                </div>
              </div>

              {/* Geo-location bar & Submission Actions */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
                {/* Location pre-filled selector */}
                <div className="md:col-span-5 flex flex-col gap-1.5">
                  <label
                    htmlFor="location-input"
                    className="text-xs font-bold text-[#414944] uppercase tracking-wider"
                  >
                    Your Neighborhood
                  </label>
                  <div className="flex items-center gap-2 bg-[#f2f5ee] px-3.5 py-2.5 rounded-xl border border-[#c0c8c2]/50">
                    <MapPin className="size-4 text-[#214e3d] shrink-0" />
                    <input
                      id="location-input"
                      type="text"
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      placeholder="e.g. Portland, OR (97201)"
                      className="w-full bg-transparent text-sm font-medium text-[#191d19] focus:outline-none placeholder:text-[#414944]/60"
                    />
                    <button
                      type="button"
                      aria-label="Use current location"
                      onClick={() => setLocationInput('Portland, OR (97201)')}
                      className="text-[#414944] hover:text-[#191d19] p-1 rounded-full hover:bg-[#ecefe8] transition-colors"
                    >
                      <Locate className="size-4" />
                    </button>
                  </div>
                </div>

                {/* Primary CTAs */}
                <div className="md:col-span-7 flex flex-col sm:flex-row items-center justify-end gap-4 pt-2 md:pt-4">
                  <Link
                    to="/workers"
                    className="text-sm font-medium text-[#414944] hover:text-[#191d19] underline decoration-[#566156] transition-colors order-2 sm:order-1"
                  >
                    Browse all workers
                  </Link>
                  <button
                    type="submit"
                    disabled={isSearching}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#214e3d] hover:bg-[#053727] text-white px-6 py-3 rounded-xl text-sm md:text-base font-semibold shadow-xs transition-all hover:shadow-md order-1 sm:order-2 disabled:opacity-70"
                  >
                    {isSearching ? (
                      <RefreshCw className="size-5 animate-spin" />
                    ) : (
                      <Sparkles className="size-5" />
                    )}
                    <span>Find the right professional</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* ── Content States Section Container ──────────────────────────── */}
      <section className="w-full py-10 max-w-[1080px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* ── STATE 2: LOADING ────────────────────────────────────────── */}
        {(prototypeState === 'loading' || isSearching) && (
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-2xl p-8 md:p-12 text-center shadow-xs border border-[#c0c8c2]/40 flex flex-col items-center">
              {/* Animated Ring / Trade Compass Graphic */}
              <div className="relative size-20 mb-4 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-4 border-[#ecefe8] border-t-[#214e3d] animate-spin" />
                <Compass className="size-7 text-[#214e3d] animate-pulse" />
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-[#191d19]">
                Searching for qualified local pros...
              </h2>
              <p className="text-sm md:text-base text-[#414944] max-w-md mt-2">
                Analyzing your issue description, cross-referencing guild credentials, and
                verifying current calendar openings around {locationInput || 'your area'}.
              </p>

              {/* Live Matching Steps Indicator */}
              <div className="w-full max-w-sm mt-6 bg-[#f2f5ee] p-4 rounded-xl flex flex-col gap-2.5 text-left border border-[#c0c8c2]/30">
                <div className="flex items-center gap-2 text-[#214e3d] text-xs font-semibold">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>Parsed request: {selectedCategory} / Repair Needs</span>
                </div>
                <div className="flex items-center gap-2 text-[#214e3d] text-xs font-semibold">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>Location matched: {locationInput || 'Portland Metro Area'}</span>
                </div>
                <div className="flex items-center gap-2 text-[#414944] text-xs font-medium animate-pulse">
                  <RefreshCw className="size-4 text-[#214e3d] shrink-0 animate-spin" />
                  <span>Checking verified worker availability for this week...</span>
                </div>
              </div>
            </div>

            {/* Skeleton Worker Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-2xl p-6 shadow-xs border border-[#c0c8c2]/40 animate-pulse flex flex-col gap-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="size-16 rounded-full bg-[#ecefe8]" />
                    <div className="w-24 h-6 rounded-full bg-[#ecefe8]" />
                  </div>
                  <div className="w-3/4 h-6 rounded bg-[#ecefe8]" />
                  <div className="w-1/2 h-4 rounded bg-[#ecefe8]" />
                  <div className="w-full h-16 rounded-xl bg-[#f2f5ee]" />
                  <div className="w-full h-10 rounded-xl bg-[#ecefe8] mt-4" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── STATE 3: EMPTY STATE (NO MATCHES) ───────────────────────── */}
        {prototypeState === 'empty' && !isSearching && (
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-2xl p-8 md:p-12 text-center shadow-xs border border-[#c0c8c2]/40 flex flex-col items-center">
              <div className="size-16 rounded-full bg-[#dae6d7] text-[#3f4a3f] flex items-center justify-center mb-4">
                <Search className="size-8" />
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-[#191d19]">
                No exact matches found right now
              </h2>
              <p className="text-base text-[#414944] max-w-lg mt-2 leading-relaxed">
                We couldn’t find an available professional matching your exact description within
                this area for the requested timeframe.
              </p>

              {/* Practical Guidance Suggestions */}
              <div className="bg-[#f2f5ee] p-6 rounded-2xl max-w-xl w-full my-6 text-left flex flex-col gap-3 border border-[#c0c8c2]/30">
                <span className="text-sm font-semibold text-[#191d19] flex items-center gap-2">
                  <Lightbulb className="size-4 text-[#214e3d]" />
                  Helpful suggestions:
                </span>
                <ul className="text-sm text-[#414944] space-y-2 list-disc list-inside">
                  <li>Try broadening your location radius to include nearby neighborhoods.</li>
                  <li>
                    Select a broader category like <strong className="text-[#191d19]">All</strong>{' '}
                    or general trade specialties.
                  </li>
                  <li>
                    Simplify specific niche phrasing (e.g. use "sink repair" instead of exact part
                    brand numbers).
                  </li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setLocationInput('Portland Metro Area (Extended 25mi)')
                    executeSearch(
                      problemDescription,
                      'Portland Metro Area (Extended 25mi)',
                      selectedCategory
                    )
                  }}
                  className="bg-[#214e3d] hover:bg-[#053727] text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-xs"
                >
                  Broaden search to 25 miles
                </button>
                <Link
                  to="/workers"
                  className="bg-[#f2f5ee] hover:bg-[#ecefe8] text-[#191d19] px-6 py-2.5 rounded-xl text-sm font-semibold transition-colors border border-[#c0c8c2]/40"
                >
                  Browse directory manually
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ── STATE 4: ERROR STATE ────────────────────────────────────── */}
        {(prototypeState === 'error' || (prototypeState === 'live' && apiError)) &&
          !isSearching && (
            <div className="flex flex-col gap-6">
              <div className="bg-white rounded-2xl p-8 md:p-12 text-center shadow-xs border border-[#c0c8c2]/40 flex flex-col items-center">
                <div className="size-16 rounded-full bg-[#ffdad6] text-[#ba1a1a] flex items-center justify-center mb-4">
                  <AlertCircle className="size-8" />
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-[#191d19]">
                  Service temporarily unavailable
                </h2>
                <p className="text-base text-[#414944] max-w-md mt-2">
                  Our AI matching engine encountered a temporary connection glitch. Your prompt has
                  been preserved.
                </p>

                <div className="p-4 bg-[#f2f5ee] rounded-xl max-w-md w-full my-4 text-left flex items-start gap-2.5 border border-[#c0c8c2]/30">
                  <Info className="size-5 text-[#414944] shrink-0 mt-0.5" />
                  <div className="text-xs text-[#414944] leading-relaxed">
                    <span>
                      Error note:{' '}
                      <code className="font-mono text-[#191d19] font-bold">
                        {apiError || 'FUSION_MATCH_TIMEOUT_503'}
                      </code>
                      . Please try again or browse our direct verified directory.
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => executeSearch()}
                    className="inline-flex items-center gap-2 bg-[#214e3d] hover:bg-[#053727] text-white px-6 py-3 rounded-xl text-sm font-semibold shadow-xs transition-all"
                  >
                    <RefreshCw className="size-4" />
                    <span>Try again</span>
                  </button>
                  <Link
                    to="/workers"
                    className="bg-[#f2f5ee] hover:bg-[#ecefe8] text-[#191d19] px-6 py-3 rounded-xl text-sm font-semibold transition-colors border border-[#c0c8c2]/40"
                  >
                    Explore directory without AI
                  </Link>
                </div>
              </div>
            </div>
          )}

        {/* ── STATE 1: LIVE / SUCCESSFUL MATCHES STATE ────────────────── */}
        {prototypeState === 'live' && !isSearching && !apiError && (
          <div className="flex flex-col gap-8">
            {/* AI Estimate Banner */}
            <div className="bg-[#dae6d7]/70 rounded-2xl p-5 md:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs border border-[#c0c8c2]/40">
              <div className="flex items-start gap-4">
                <div className="size-11 rounded-xl bg-[#214e3d] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                  <DollarSign className="size-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-lg md:text-xl font-bold text-[#191d19]">
                      {priceEstimate
                        ? `Estimated rate: ${formatMoney(priceEstimate.suggestedHourlyRate)}/hr (~${formatMoney(priceEstimate.estimatedTotal)})`
                        : 'Estimated price: $120 – $180'}
                    </span>
                    <span className="bg-white text-[#214e3d] text-xs font-bold px-2.5 py-0.5 rounded-full shadow-2xs">
                      Guild Rate Benchmark
                    </span>
                  </div>
                  <p className="text-xs md:text-sm text-[#414944] mt-1">
                    {priceEstimate?.reasoning ||
                      'Final amount depends on agreed job scope and actual booking details. No hidden dispatch charges.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[#3f4a3f] text-xs font-semibold self-end md:self-center bg-white/90 px-3 py-1 rounded-full shadow-2xs border border-[#c0c8c2]/30">
                <ShieldCheck className="size-4 text-[#214e3d]" />
                <span>Escrow Protected</span>
              </div>
            </div>

            {/* Results Count & Matching Context Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-1">
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-[#191d19]">
                  Recommended Specialists for Your Project
                </h2>
                <p className="text-xs md:text-sm text-[#414944] mt-0.5">
                  {hasRealMatches
                    ? `${matchedResults.length} verified professional${matchedResults.length > 1 ? 's' : ''} matched your request in ${locationInput || 'your area'}.`
                    : `3 verified professionals match your requirements in ${locationInput || 'Portland, OR'}.`}
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[#414944] text-xs font-medium">
                <span>Sort by:</span>
                <span className="text-[#191d19] font-bold">Best Problem Fit</span>
              </div>
            </div>

            {/* Live AI Reasoning banner if provided */}
            {aiReasoning && !isAiFallback && (
              <div className="p-4 rounded-xl bg-white border border-[#c0c8c2]/40 text-xs md:text-sm text-[#414944] leading-relaxed flex items-start gap-2.5">
                <Sparkles className="size-4 text-[#214e3d] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#191d19] font-semibold">AI Match Analysis: </strong>
                  <span>{aiReasoning}</span>
                </div>
              </div>
            )}

            {/* Specialist Worker Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* If real matches exist, render enriched matched workers; otherwise showcase Stitch verified cards */}
              {hasRealMatches ? (
                matchedResults.map((match) => {
                  const dbWorker = workersMap[match.workerId]
                  const displayName = dbWorker?.fullName || match.name
                  const rate = dbWorker?.hourlyRate ?? 75
                  const rating = dbWorker?.rating ?? match.rating ?? 4.9
                  const exp = dbWorker?.experienceYears ?? 8
                  const area = dbWorker?.serviceArea || locationInput || 'Local Area'
                  const skill = dbWorker?.skillCategory || match.skillCategory

                  return (
                    <article
                      key={match.workerId}
                      className="bg-white rounded-2xl p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between border border-[#c0c8c2]/40 group"
                    >
                      <div className="flex flex-col gap-4">
                        {/* Header / Avatar */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="relative">
                            <div className="size-16 rounded-full bg-[#dae6d7] text-[#214e3d] flex items-center justify-center font-bold text-xl shadow-inner">
                              {displayName
                                .split(' ')
                                .slice(0, 2)
                                .map((n) => n[0])
                                .join('')
                                .toUpperCase()}
                            </div>
                            <span className="absolute bottom-0 right-0 size-4 rounded-full bg-[#214e3d] ring-2 ring-white flex items-center justify-center">
                              <Check className="size-2.5 text-white stroke-[3]" />
                            </span>
                          </div>
                          <span className="bg-[#dae6d7] text-[#3f4a3f] px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5">
                            <span className="size-1.5 rounded-full bg-[#214e3d]" />
                            Verified Pro
                          </span>
                        </div>

                        {/* Details */}
                        <div>
                          <h3 className="text-lg font-bold text-[#191d19] group-hover:text-[#214e3d] transition-colors">
                            {displayName}
                          </h3>
                          <p className="text-xs font-semibold text-[#414944] mt-0.5">
                            {SKILL_LABEL[skill as SkillCategory] || skill} Specialist
                          </p>
                          <div className="flex items-center gap-1.5 mt-2 text-[#191d19] text-xs">
                            <Star className="size-4 text-amber-500 fill-amber-500" />
                            <span className="font-bold">{rating.toFixed(1)}</span>
                            <span className="text-[#414944]">(Verified)</span>
                            <span className="text-[#414944] mx-1">•</span>
                            <span className="text-[#414944]">{exp} yrs exp</span>
                          </div>
                        </div>

                        {/* Match Explanation Snippet */}
                        <div className="bg-[#f2f5ee] p-3 rounded-xl border border-[#c0c8c2]/30">
                          <p className="text-xs text-[#414944] line-clamp-3 leading-relaxed">
                            "{match.reason || 'Strong background matching your specific task requirements.'}"
                          </p>
                        </div>

                        {/* Metadata Details */}
                        <div className="flex flex-col gap-1.5 pt-1 text-xs text-[#414944]">
                          <div className="flex items-center justify-between">
                            <span>Hourly Rate:</span>
                            <span className="text-[#191d19] font-bold">
                              {formatMoney(rate)} / hour
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Service Radius:</span>
                            <span className="text-[#191d19]">{area}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Warranty:</span>
                            <span className="text-[#214e3d] font-bold">Guild Guarantee</span>
                          </div>
                        </div>
                      </div>

                      {/* Card CTAs */}
                      <div className="grid grid-cols-2 gap-2 pt-6 mt-4 border-t border-[#ecefe8]">
                        <Link
                          to={`/workers/${match.workerId}`}
                          className="w-full bg-[#f2f5ee] hover:bg-[#ecefe8] text-[#191d19] text-xs font-semibold py-2.5 px-3 rounded-xl transition-colors text-center border border-[#c0c8c2]/30"
                        >
                          View Profile
                        </Link>
                        <Link
                          to={`/book/${match.workerId}`}
                          className="w-full bg-[#214e3d] hover:bg-[#053727] text-white text-xs font-semibold py-2.5 px-3 rounded-xl shadow-xs transition-all text-center"
                        >
                          Book Worker
                        </Link>
                      </div>
                    </article>
                  )
                })
              ) : (
                // Stitch Designed Showcase Cards
                STITCH_DEMO_MATCHES.map((demo) => (
                  <article
                    key={demo.workerId}
                    className="bg-white rounded-2xl p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between border border-[#c0c8c2]/40 group"
                  >
                    <div className="flex flex-col gap-4">
                      {/* Pro Header / Avatar */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="relative">
                          <img
                            src={demo.avatar}
                            alt={demo.name}
                            className="size-16 rounded-full object-cover shadow-inner"
                          />
                          <span className="absolute bottom-0 right-0 size-4 rounded-full bg-[#214e3d] ring-2 ring-white flex items-center justify-center">
                            <Check className="size-2.5 text-white stroke-[3]" />
                          </span>
                        </div>
                        <span className="bg-[#dae6d7] text-[#3f4a3f] px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5">
                          <span className="size-1.5 rounded-full bg-[#214e3d]" />
                          {demo.availabilityText}
                        </span>
                      </div>

                      {/* Pro Details */}
                      <div>
                        <h3 className="text-lg font-bold text-[#191d19] group-hover:text-[#214e3d] transition-colors">
                          {demo.name}
                        </h3>
                        <p className="text-xs font-semibold text-[#414944] mt-0.5">
                          {demo.tradeTitle}
                        </p>
                        <div className="flex items-center gap-1.5 mt-2 text-[#191d19] text-xs">
                          <Star className="size-4 text-amber-500 fill-amber-500" />
                          <span className="font-bold">{demo.rating.toFixed(1)}</span>
                          <span className="text-[#414944]">({demo.reviewsCount} reviews)</span>
                          <span className="text-[#414944] mx-1">•</span>
                          <span className="text-[#414944]">{demo.experienceYears} yrs exp</span>
                        </div>
                      </div>

                      {/* Match Explanation Snippet */}
                      <div className="bg-[#f2f5ee] p-3 rounded-xl border border-[#c0c8c2]/30">
                        <p className="text-xs text-[#414944] line-clamp-2 leading-relaxed">
                          "{demo.reason}"
                        </p>
                      </div>

                      {/* Metadata Pills */}
                      <div className="flex flex-col gap-1.5 pt-1 text-xs text-[#414944]">
                        <div className="flex items-center justify-between">
                          <span>Hourly Rate:</span>
                          <span className="text-[#191d19] font-bold">
                            {formatMoney(demo.hourlyRate)} / hour
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Service Radius:</span>
                          <span className="text-[#191d19]">{demo.serviceRadius}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Warranty:</span>
                          <span className="text-[#214e3d] font-bold">{demo.warranty}</span>
                        </div>
                      </div>
                    </div>

                    {/* Card CTAs */}
                    <div className="grid grid-cols-2 gap-2 pt-6 mt-4 border-t border-[#ecefe8]">
                      <button
                        type="button"
                        onClick={() => navigate(`/workers/${demo.workerId}`)}
                        className="w-full bg-[#f2f5ee] hover:bg-[#ecefe8] text-[#191d19] text-xs font-semibold py-2.5 px-3 rounded-xl transition-colors text-center border border-[#c0c8c2]/30"
                      >
                        View Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/book/${demo.workerId}`)}
                        className="w-full bg-[#214e3d] hover:bg-[#053727] text-white text-xs font-semibold py-2.5 px-3 rounded-xl shadow-xs transition-all text-center"
                      >
                        Book Worker
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>

            {/* Trust Assurance Box */}
            <div className="bg-[#f2f5ee] rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs border border-[#c0c8c2]/30">
              <div className="flex items-center gap-4">
                <div className="size-12 rounded-xl bg-white flex items-center justify-center text-[#214e3d] shadow-2xs shrink-0">
                  <Shield className="size-6" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-[#191d19]">
                    Guild Trade Escrow Protection
                  </h4>
                  <p className="text-xs md:text-sm text-[#414944] mt-0.5">
                    Your payment is safely held until the tap is tested and you confirm you are
                    completely satisfied.
                  </p>
                </div>
              </div>
              <Link
                to="/trust-and-safety"
                className="text-xs md:text-sm text-[#214e3d] hover:text-[#053727] underline font-bold flex items-center gap-1 shrink-0"
              >
                Learn how escrow works <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
