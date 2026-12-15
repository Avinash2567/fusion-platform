import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import type { Role } from '@/api/types'
import { ROLE_HOME } from '@/components/layout/navConfig'
import { ROLE_LABEL } from '@/lib/labels'
import { useAuth } from './AuthContext'

/** Requires a signed-in user, and optionally one of the given roles. */
export function RequireAuth({ roles }: { roles?: Role[] }) {
  const { session, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (roles && !roles.includes(session.role)) {
    const requiredRole = roles.map((role) => ROLE_LABEL[role]).join(' or ')
    return (
      <main className="flex min-h-screen items-center justify-center bg-auth-obsidian px-4 py-12 text-white">
        <section className="w-full max-w-lg rounded-3xl border border-auth-glass-border bg-white/5 p-8 shadow-2xl shadow-black/30 backdrop-blur-xl">
          <div className="mb-5 inline-flex size-12 items-center justify-center rounded-2xl bg-auth-indigo/15 text-auth-violet">
            <span aria-hidden="true" className="text-xl font-bold">!</span>
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-auth-violet">Access Restricted</p>
          <h1 className="mt-2 text-2xl font-semibold">This area needs another role</h1>
          <p className="mt-3 text-sm leading-6 text-white/70">
            Your current role is <strong className="text-white">{ROLE_LABEL[session.role]}</strong>.
            {' '}Required role: <strong className="text-white">{requiredRole}</strong>.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate(ROLE_HOME[session.role])}
              className="rounded-xl bg-auth-indigo px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-auth-violet"
            >
              Go to my {ROLE_LABEL[session.role]} home
            </button>
            <button
              type="button"
              onClick={() => {
                logout()
                navigate('/login', { replace: true })
              }}
              className="rounded-xl border border-auth-glass-border px-4 py-2.5 text-sm font-semibold text-white/90 transition hover:bg-white/10"
            >
              Sign Out
            </button>
          </div>
        </section>
      </main>
    )
  }
  return <Outlet />
}

/** Login and register are only for signed-out visitors. */
export function GuestOnly() {
  const { session } = useAuth()
  if (session) return <Navigate to={ROLE_HOME[session.role]} replace />
  return <Outlet />
}
