import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Send } from 'lucide-react'
import { createDispute } from '@/api/disputes'
import { updateBookingStatus } from '@/api/bookings'
import type { DisputeResponse } from '@/api/types'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Alert } from '@/components/ui/Feedback'

const COMMON_REASONS = [
  { value: 'Workmanship quality issues', label: 'Workmanship quality issues' },
  { value: 'Incomplete or unfinished work', label: 'Incomplete or unfinished work' },
  { value: 'Safety or building standard concerns', label: 'Safety or building standard concerns' },
  { value: 'Schedule breach or contractor no-show', label: 'Schedule breach or contractor no-show' },
  { value: 'Billing or scope discrepancy', label: 'Billing or scope discrepancy' },
  { value: 'Other', label: 'Other' },
]

interface RaiseDisputeModalProps {
  open: boolean
  onClose: () => void
  bookingId: number
  onDisputeCreated?: (dispute: DisputeResponse) => void
}

export function RaiseDisputeModal({
  open,
  onClose,
  bookingId,
  onDisputeCreated,
}: RaiseDisputeModalProps) {
  const navigate = useNavigate()

  const [reasonCategory, setReasonCategory] = useState(COMMON_REASONS[0].value)
  const [customReason, setCustomReason] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    const effectiveReason =
      reasonCategory === 'Other' ? customReason.trim() : reasonCategory

    if (!effectiveReason) {
      setError('Please specify a reason for this dispute.')
      return
    }

    if (!description.trim()) {
      setError('Please provide a detailed description of the dispute.')
      return
    }

    setLoading(true)
    try {
      const dispute = await createDispute({
        bookingId,
        reason: effectiveReason.slice(0, 255),
        description: description.trim().slice(0, 1000),
      })

      // Attempt to set booking status to DISPUTED if possible
      try {
        await updateBookingStatus(bookingId, { status: 'DISPUTED' })
      } catch {
        // Status transition may already have been updated or require distinct role
      }

      if (onDisputeCreated) {
        onDisputeCreated(dispute)
      }

      onClose()
      navigate(`/disputes/${dispute.id}`)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Failed to submit dispute. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Raise a Service Dispute"
      description={`Submit an official dispute record for Booking #${bookingId}. Our cooperative administrators and neutral AI tools will assist in resolution.`}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={loading}
            leftIcon={<Send className="size-4" />}
            onClick={handleSubmit}
          >
            Submit Dispute
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <Alert tone="danger" title="Dispute Submission Error">
            {error}
          </Alert>
        )}

        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="size-5 text-amber-700 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Disputes initiate cooperative review. Escrow funds will remain held securely until the
            matter is resolved by mutual agreement or administrative review.
          </p>
        </div>

        <Select
          id="dispute-reason-category"
          label="Dispute Reason"
          value={reasonCategory}
          onChange={(e) => setReasonCategory(e.target.value)}
        >
          {COMMON_REASONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </Select>

        {reasonCategory === 'Other' && (
          <Input
            id="custom-dispute-reason"
            label="Specific Reason"
            required
            placeholder="Summarize the core issue in a few words"
            value={customReason}
            onChange={(e) => setCustomReason(e.target.value)}
            maxLength={255}
          />
        )}

        <Textarea
          id="dispute-description"
          label="Detailed Description"
          required
          rows={5}
          placeholder="Explain what occurred, what was agreed upon, and what corrective action or resolution you are seeking..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
          hint={`${description.length}/1000 characters. Be concise, factual, and specific.`}
        />
      </form>
    </Modal>
  )
}
