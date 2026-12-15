import { useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import { ROLE_HOME, NAV_ITEMS } from './navConfig'
import { ROLE_LABEL } from '@/lib/labels'
import { FusionAiCopilot } from '@/components/ai/FusionAiCopilot'

const themes = {
  customer: {
    canvas: 'bg-customer-canvas',
    border: 'border-customer-card-border',
    badge: 'bg-customer-primary text-white',
    active: 'bg-customer-primary text-white',
    idle: 'text-slate-700 hover:bg-customer-canvas',
  },
  admin: {
    canvas: 'bg-admin-canvas',
    border: 'border-stone-200',
    badge: 'bg-admin-accent text-white',
    active: 'bg-admin-primary text-white',
    idle: 'text-stone-700 hover:bg-admin-canvas',
  },
}

export function AppShell() {
  const { session, logout } = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  const isAdmin = session.role === 'COOP_ADMIN'
  const theme = isAdmin ? themes.admin : themes.customer
  const roleLabel = ROLE_LABEL[session.role]

  return (
    <div className={`min-h-screen ${theme.canvas}`}>
      <header className={`sticky top-0 z-30 flex h-16 items-center justify-between border-b ${theme.border} bg-white/90 px-4 backdrop-blur sm:px-6`}>
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label={drawerOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={drawerOpen}
            aria-controls="app-navigation"
            onClick={() => setDrawerOpen((open) => !open)}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            {drawerOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
          <Link to={ROLE_HOME[session.role]} className="text-lg font-extrabold tracking-[0.16em] text-slate-900">
            FUSION
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <span className="max-w-20 truncate text-[10px] text-slate-700 sm:max-w-56 sm:text-sm" title={session.email}>
            {session.email}
          </span>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${theme.badge}`}>{roleLabel}</span>
          <button
            type="button"
            onClick={() => {
              logout()
              navigate('/login', { replace: true })
            }}
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            Sign Out
          </button>
        </div>
      </header>

      {drawerOpen && (
        <button
          type="button"
          aria-label="Close navigation drawer"
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <div className="flex min-h-[calc(100vh_-_4rem)]">
        <aside
          id="app-navigation"
          aria-label={`${roleLabel} navigation`}
          className={`fixed inset-y-16 left-0 z-40 flex w-72 flex-col border-r ${theme.border} bg-white p-4 transition-transform duration-200 lg:sticky lg:top-16 lg:z-10 lg:h-[calc(100vh_-_4rem)] lg:w-64 lg:translate-x-0 ${
            drawerOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">{roleLabel} workspace</p>
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS[session.role].map(({ label, to, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive ? theme.active : theme.idle
                  }`
                }
              >
                <Icon className="size-[18px]" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className={`mt-auto border-t ${theme.border} pt-4`}>
            <p className="truncate px-3 text-xs text-slate-500" title={session.email}>{session.email}</p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
      <FusionAiCopilot />
    </div>
  )
}
