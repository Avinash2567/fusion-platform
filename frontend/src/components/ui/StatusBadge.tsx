import type {
  BookingStatus,
  DisputeStatus,
  EscrowStatus,
  WorkerAvailabilityStatus,
} from '@/api/types'
import { Badge, type BadgeTone } from './Badge'

type Entry = { label: string; tone: BadgeTone }

const BOOKING: Record<BookingStatus, Entry> = {
  PENDING: { label: 'Pending', tone: 'warning' },
  ACCEPTED: { label: 'Accepted', tone: 'info' },
  IN_PROGRESS: { label: 'In progress', tone: 'brand' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  DISPUTED: { label: 'Disputed', tone: 'danger' },
}

const ESCROW: Record<EscrowStatus, Entry> = {
  HELD: { label: 'Held in escrow', tone: 'warning' },
  RELEASED_TO_WORKER: { label: 'Released to worker', tone: 'success' },
  REFUNDED: { label: 'Refunded', tone: 'neutral' },
}

const DISPUTE: Record<DisputeStatus, Entry> = {
  OPEN: { label: 'Open', tone: 'warning' },
  RESOLVED: { label: 'Resolved', tone: 'success' },
}

const AVAILABILITY: Record<WorkerAvailabilityStatus, Entry> = {
  AVAILABLE: { label: 'Available', tone: 'success' },
  UNAVAILABLE: { label: 'Unavailable', tone: 'neutral' },
  ON_JOB: { label: 'On a job', tone: 'info' },
}

const render = ({ label, tone }: Entry) => (
  <Badge tone={tone} dot>
    {label}
  </Badge>
)

export const BookingStatusBadge = ({ status }: { status: BookingStatus }) => render(BOOKING[status])
export const EscrowStatusBadge = ({ status }: { status: EscrowStatus }) => render(ESCROW[status])
export const DisputeStatusBadge = ({ status }: { status: DisputeStatus }) => render(DISPUTE[status])
export const AvailabilityBadge = ({ status }: { status: WorkerAvailabilityStatus }) => render(AVAILABILITY[status])
