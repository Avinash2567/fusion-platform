import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { cn } from '@/lib/cn'
import { Footer } from './Footer'
import { Navbar } from './Navbar'
import { Sidebar } from './Sidebar'
import { hasSidebar } from './navConfig'

export function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

/** Landing, login and register: top bar and footer, no sidebar. */
export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

/** Signed-in screens. Customers get a top-nav marketplace; workers and admins add a sidebar. */
export function AppShell() {
  const { session } = useAuth()
  const sidebar = session ? hasSidebar(session.role) : false

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="flex flex-1">
        {sidebar && <Sidebar />}
        <main className="min-w-0 flex-1">
          <div className={cn('px-4 py-6 sm:px-6 sm:py-8', sidebar ? 'max-w-6xl lg:px-8' : 'mx-auto max-w-7xl lg:px-8')}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
