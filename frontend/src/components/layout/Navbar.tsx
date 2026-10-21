import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, X, User } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import { cn } from '@/lib/cn'
import { ROLE_HOME, NAV_ITEMS, hasSidebar } from './navConfig'
import { UserMenu } from './UserMenu'

export function Navbar() {
  const { session } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const items = session ? NAV_ITEMS[session.role] : []
  const fluid = session ? hasSidebar(session.role) : false
  // Customers see their links inline; workers and admins use the sidebar on desktop.
  const inlineLinks = session && !hasSidebar(session.role)

  return (
    <header className="sticky top-0 z-50 w-full bg-surface/90 backdrop-blur-md shadow-[0_1px_8px_rgba(41,45,41,0.04)] border-b border-outline-variant/30">
      <div
        className={cn(
          'flex h-20 items-center justify-between gap-4 px-4 sm:px-6',
          !fluid && 'mx-auto max-w-[1280px] lg:px-8',
        )}
      >
        {/* Brand & Left Navigation */}
        <div className="flex h-full items-center gap-6 lg:gap-8">
          <Link
            to={session ? ROLE_HOME[session.role] : '/'}
            className="flex items-center gap-1.5 focus:outline-none"
            aria-label="FUSION home"
          >
            <span className="font-bold text-xl sm:text-2xl tracking-tight uppercase text-on-surface">
              FUSION
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-primary-container mb-0.5"></span>
          </Link>

          {/* Authenticated Customer Inline Nav Links */}
          {inlineLinks && (
            <nav aria-label="Main" className="hidden md:flex items-center gap-1.5">
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'px-3.5 py-2 font-medium text-sm rounded-lg transition-colors',
                      isActive
                        ? 'bg-secondary-container text-on-secondary-fixed-variant font-semibold shadow-xs'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          )}

          {/* Public Discovery Nav Links (Guest) */}
          {!session && (
            <nav aria-label="Main" className="hidden md:flex items-center gap-1.5">
              <NavLink
                to="/workers"
                className={({ isActive }) =>
                  cn(
                    'px-3.5 py-2 font-medium text-sm rounded-lg transition-colors',
                    isActive
                      ? 'bg-secondary-container text-on-secondary-fixed-variant font-semibold'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container',
                  )
                }
              >
                Find Workers
              </NavLink>
            </nav>
          )}
        </div>

        {/* Right Actions & Auth */}
        <div className="flex items-center gap-3">
          {session ? (
            <>
              <UserMenu />
              <button
                type="button"
                onClick={() => setMobileOpen((value) => !value)}
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav"
                className="rounded-lg p-2 text-on-surface-variant hover:bg-surface-container lg:hidden"
              >
                {mobileOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
                <span className="sr-only">{mobileOpen ? 'Close menu' : 'Open menu'}</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 font-semibold text-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-xl transition-colors"
              >
                Log In
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 font-semibold text-sm bg-primary-container text-on-primary hover:bg-primary rounded-xl transition-colors shadow-xs"
              >
                Sign Up
              </Link>
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary">
                <User className="size-4" aria-hidden />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      {session && mobileOpen && (
        <nav
          id="mobile-nav"
          aria-label="Main"
          className="border-t border-outline-variant/30 bg-surface px-4 py-3 space-y-1 lg:hidden"
        >
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-secondary-container text-on-secondary-fixed-variant font-semibold'
                    : 'text-on-surface-variant hover:bg-surface-container',
                )
              }
            >
              <item.icon className="size-5" aria-hidden />
              {item.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  )
}
