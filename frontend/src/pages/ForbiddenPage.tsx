import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import { ROLE_HOME } from '@/components/layout/navConfig'
import { buttonClasses } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/Feedback'

export function ForbiddenPage() {
  const { session } = useAuth()
  return (
    <div className="mx-auto max-w-xl py-10">
      <EmptyState
        icon={ShieldAlert}
        title="You don’t have access to this page"
        description="This area is for a different type of account."
        action={
          <Link to={session ? ROLE_HOME[session.role] : '/'} className={buttonClasses()}>
            Go to your account
          </Link>
        }
      />
    </div>
  )
}
