import { NavLink } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { cn } from '@/lib/cn'
import { ROLE_LABEL } from '@/lib/labels'
import { NAV_ITEMS } from './navConfig'

export function Sidebar() {
  const { session } = useAuth()
  if (!session) return null

  return (
    <aside className="hidden w-60 shrink-0 border-r border-ink-200 bg-white lg:block">
      <div className="sticky top-16 flex h-[calc(100vh-4rem)] flex-col px-3 py-5">
        <p className="px-3 pb-2 text-sm font-semibold text-ink-500">{ROLE_LABEL[session.role]}</p>
        <nav aria-label="Sidebar" className="flex flex-col gap-0.5">
          {NAV_ITEMS[session.role].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium',
                  isActive ? 'bg-brand-50 text-brand-800' : 'text-ink-700 hover:bg-ink-50 hover:text-ink-900',
                )
              }
            >
              <item.icon className="size-[18px]" aria-hidden />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </aside>
  )
}
