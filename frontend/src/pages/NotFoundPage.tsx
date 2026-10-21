import { Link } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import { buttonClasses } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/Feedback'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <EmptyState
        icon={SearchX}
        title="Page not found"
        description="The link may be wrong, or the page may have moved."
        action={
          <Link to="/" className={buttonClasses()}>
            Back to home
          </Link>
        }
      />
    </div>
  )
}
