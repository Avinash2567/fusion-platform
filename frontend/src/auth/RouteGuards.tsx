import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { Role } from '@/api/types'
import { ForbiddenPage } from '@/pages/ForbiddenPage'
import { ROLE_HOME } from '@/components/layout/navConfig'
import { useAuth } from './AuthContext'

/** Requires a signed-in user, and optionally one of the given roles. */
export function RequireAuth({ roles }: { roles?: Role[] }) {
  const { session } = useAuth()
  const location = useLocation()

  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (roles && !roles.includes(session.role)) return <ForbiddenPage />
  return <Outlet />
}

/** Login and register are only for signed-out visitors. */
export function GuestOnly() {
  const { session } = useAuth()
  if (session) return <Navigate to={ROLE_HOME[session.role]} replace />
  return <Outlet />
}
