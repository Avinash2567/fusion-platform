import { useEffect, useRef, useState } from 'react'
import { ChevronDown, LogOut } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import { ROLE_LABEL } from '@/lib/labels'

export function UserMenu() {
  const { session, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!session) return null
  const initial = session.email.charAt(0).toUpperCase()

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-md py-1 pl-1 pr-2 hover:bg-ink-100"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-brand-700 text-sm font-semibold text-white">
          {initial}
        </span>
        <ChevronDown className="size-4 text-ink-500" aria-hidden />
        <span className="sr-only">Account menu</span>
      </button>

      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-2 w-64 rounded-lg border border-ink-200 bg-white py-1 shadow-lg">
          <div className="border-b border-ink-200 px-4 py-3">
            <p className="truncate text-sm font-medium text-ink-900">{session.email}</p>
            <p className="mt-0.5 text-sm text-ink-500">{ROLE_LABEL[session.role]}</p>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              logout()
            }}
            className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-ink-700 hover:bg-ink-50"
          >
            <LogOut className="size-4 text-ink-500" aria-hidden />
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
