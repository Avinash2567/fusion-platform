// Mirrors the Spring Boot DTOs and enums exactly. LocalDateTime values arrive as
// ISO strings without a zone (e.g. "2026-10-10T10:00:00"); BigDecimal arrives as number.

export const ROLES = ['CUSTOMER', 'WORKER', 'COOP_ADMIN'] as const
export type Role = (typeof ROLES)[number]

export const SKILL_CATEGORIES = ['ELECTRICIAN', 'PLUMBER', 'CARPENTER', 'CLEANING'] as const
export type SkillCategory = (typeof SKILL_CATEGORIES)[number]

export type WorkerAvailabilityStatus = 'AVAILABLE' | 'UNAVAILABLE' | 'ON_JOB'
export type BookingStatus = 'PENDING' | 'ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'DISPUTED'
export type EscrowStatus = 'HELD' | 'RELEASED_TO_WORKER' | 'REFUNDED'
export type DisputeStatus = 'OPEN' | 'RESOLVED'
export type EquityTransactionType = 'EARNED' | 'REDEEMED'

/* Auth */
export interface RegisterRequest {
  fullName: string
  email: string
  phone: string
  password: string
  role?: Role
  skillCategory?: SkillCategory
  hourlyRate?: number
  experienceYears?: number
  serviceArea?: string
}
export interface LoginRequest { email: string; password: string }
export interface AuthResponse { token: string; tokenType: string; userId: number; email: string; role: Role }
export interface CurrentUserResponse { email: string; fullName: string; phone: string }

/* Workers */
export interface WorkerResponse {
  id: number
  userId: number
  fullName: string
  skillCategory: SkillCategory
  hourlyRate: number
  availabilityStatus: WorkerAvailabilityStatus
  rating: number
  experienceYears: number
  serviceArea: string
}
export interface UpdateWorkerAvailabilityRequest { availabilityStatus: WorkerAvailabilityStatus }

/* Bookings */
export interface CreateBookingRequest {
  workerId: number
  serviceCategory: SkillCategory
  jobDescription: string // max 1000
  scheduledTime: string // must be in the future
  estimatedHours: number // min 0.5
  serviceTitle?: string
  serviceAddress?: string
  latitude?: number
  longitude?: number
  scheduledAt?: string
}
export interface UpdateBookingStatusRequest { status: BookingStatus }
export interface BookingResponse {
  id: number
  customerId: number
  workerId: number
  serviceCategory: SkillCategory
  jobDescription: string
  status: BookingStatus
  totalAmount: number
  scheduledTime: string
  serviceTitle?: string | null
  serviceAddress?: string | null
  latitude?: number | null
  longitude?: number | null
  scheduledAt?: string | null
  createdAt: string
  completedAt: string | null
}

/* Escrow */
export interface CreateEscrowRequest { bookingId: number; amount: number } // min 0.01
export interface EscrowResponse {
  id: number
  bookingId: number
  amount: number
  status: EscrowStatus
  transactionTimestamp: string
  releasedAt: string | null
}

/* Disputes */
export interface CreateDisputeRequest { bookingId: number; reason: string; description: string } // 255 / 1000
export interface ResolveDisputeRequest { resolution: string; adminNotes?: string } // 1000 each
export interface DisputeResponse {
  id: number
  bookingId: number
  raisedByUserId: number
  reason: string
  description: string
  status: DisputeStatus
  adminNotes: string | null
  resolution: string | null
  createdAt: string
  resolvedAt: string | null
}

/* Co-op equity */
export interface EquityTransactionResponse {
  id: number
  workerId: number
  bookingId: number | null
  points: number
  transactionType: EquityTransactionType
  description: string
  createdAt: string
}
export interface EquityDashboardResponse {
  workerId: number
  currentEquity: number
  totalEarned: number
  totalRedeemed: number
  recentTransactions: EquityTransactionResponse[]
}

/* AI */
export interface SmartMatchRequest { requirement: string; location: string; context?: string }
export interface MatchedWorker { workerId: number; name: string; skillCategory: string; rating: number; reason: string }
export interface SmartMatchResponse { matches: MatchedWorker[]; aiReasoning: string }
export interface FairPriceRequest { serviceCategory: string; estimatedHours: number; location: string }
export interface FairPriceResponse {
  suggestedHourlyRate: number
  estimatedTotal: number
  reasoning: string
  assumptions: string[]
}
export interface DisputeSummaryResponse {
  issue: string | null
  bookingDetails: string | null
  customerSide: string | null
  workerSide: string | null
  unresolvedPoints: string | null
  suggestedFactsForReview: string | null
  rawSummary: string | null
}
