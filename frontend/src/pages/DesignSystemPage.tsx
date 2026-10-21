import { useState, type ReactNode } from 'react'
import { Inbox, Plus, Search } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card'
import { Alert, EmptyState, PageHeader, PageLoader, Skeleton, Spinner } from '@/components/ui/Feedback'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { AvailabilityBadge, BookingStatusBadge, DisputeStatusBadge, EscrowStatusBadge } from '@/components/ui/StatusBadge'
import { Textarea } from '@/components/ui/Textarea'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 text-lg font-semibold text-ink-900">{title}</h2>
      {children}
    </section>
  )
}

/** Development-only reference for the component library. Not routed in production builds. */
export function DesignSystemPage() {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHeader title="Design system" description="Development reference. This route does not exist in production builds." />

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Book now</Button>
          <Button variant="secondary">Cancel</Button>
          <Button variant="ghost">Skip</Button>
          <Button variant="danger">Refund payment</Button>
          <Button leftIcon={<Plus className="size-4" />}>With icon</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
        </div>
      </Section>

      <Section title="Form controls">
        <Card>
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Input label="Search" placeholder="Electrician in your area" leftIcon={<Search className="size-4" />} />
            <Input label="Email" type="email" defaultValue="name@example" error="Enter a valid email address." />
            <Select label="Service" defaultValue="">
              <option value="" disabled>Choose a service</option>
              <option>Electrician</option>
              <option>Plumber</option>
            </Select>
            <Input label="Estimated hours" type="number" hint="Minimum 0.5 hours." />
            <div className="sm:col-span-2">
              <Textarea label="Describe the job" maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
            </div>
          </CardBody>
          <CardFooter>
            <Button variant="secondary">Cancel</Button>
            <Button>Save</Button>
          </CardFooter>
        </Card>
      </Section>

      <Section title="Badges and statuses">
        <div className="flex flex-wrap gap-2">
          <Badge>Neutral</Badge>
          <Badge tone="brand">Brand</Badge>
          <Badge tone="success">Success</Badge>
          <Badge tone="warning">Warning</Badge>
          <Badge tone="danger">Danger</Badge>
          <Badge tone="info">Info</Badge>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {(['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'DISPUTED'] as const).map((s) => (
            <BookingStatusBadge key={s} status={s} />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <EscrowStatusBadge status="HELD" />
          <EscrowStatusBadge status="RELEASED_TO_WORKER" />
          <EscrowStatusBadge status="REFUNDED" />
          <DisputeStatusBadge status="OPEN" />
          <DisputeStatusBadge status="RESOLVED" />
          <AvailabilityBadge status="AVAILABLE" />
          <AvailabilityBadge status="ON_JOB" />
          <AvailabilityBadge status="UNAVAILABLE" />
        </div>
      </Section>

      <Section title="Alerts">
        <div className="space-y-3">
          <Alert tone="info" title="Escrow is held">Release it once the job is finished.</Alert>
          <Alert tone="success">Availability updated.</Alert>
          <Alert tone="warning">Worker is not available at that time.</Alert>
          <Alert tone="danger" title="Couldn’t create the booking">Service category does not match worker skill.</Alert>
        </div>
      </Section>

      <Section title="Loading and empty states">
        <Card>
          <CardHeader title="Loading" description="Spinner, page loader and skeletons" action={<Spinner />} />
          <CardBody className="space-y-3">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </CardBody>
        </Card>
        <div className="mt-4"><PageLoader label="Loading workers" /></div>
        <div className="mt-4">
          <EmptyState icon={Inbox} title="No bookings yet" description="When you book a worker, it shows up here." action={<Button>Find workers</Button>} />
        </div>
      </Section>

      <Section title="Modal">
        <Button variant="secondary" onClick={() => setOpen(true)}>Open modal</Button>
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title="Release payment?"
          description="The worker will be paid the escrowed amount. This can’t be undone."
          footer={
            <>
              <Button variant="secondary" onClick={() => setOpen(false)}>Not yet</Button>
              <Button onClick={() => setOpen(false)}>Release payment</Button>
            </>
          }
        >
          <p className="text-sm text-ink-600">Only release payment once the work is complete.</p>
        </Modal>
      </Section>
    </div>
  )
}
