import { Construction } from 'lucide-react'
import { EmptyState, PageHeader } from '@/components/ui/Feedback'

interface PlaceholderPageProps {
  title: string
  description: string
  /** Real backend endpoints this screen will use. Shown in development only. */
  endpoints?: string[]
  note?: string
}

export function PlaceholderPage({ title, description, endpoints, note }: PlaceholderPageProps) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <EmptyState
        icon={Construction}
        title="This screen is coming in a later step"
        description="The navigation, access control and API client for it are already in place."
      />
      {import.meta.env.DEV && (endpoints || note) && (
        <div className="mt-4 rounded-md border border-ink-200 bg-white p-4 text-sm text-ink-600">
          <p className="font-medium text-ink-800">Developer note (hidden in production)</p>
          {endpoints && (
            <ul className="mt-1 list-inside list-disc">
              {endpoints.map((endpoint) => (
                <li key={endpoint}>{endpoint}</li>
              ))}
            </ul>
          )}
          {note && <p className="mt-2">{note}</p>}
        </div>
      )}
    </>
  )
}
