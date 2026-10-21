import {
  CalendarCheck,
  Coins,
  LayoutGrid,
  Scale,
  Search,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '@/api/types'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
}

// Only routes that map to real backend capabilities. The backend has no list endpoints for
// bookings or disputes, so "My bookings" and the admin lookup are by-id screens for now.
export const NAV_ITEMS: Record<Role, NavItem[]> = {
  CUSTOMER: [
    { label: 'Find workers', to: '/workers', icon: Search },
    { label: 'Find help', to: '/find-help', icon: Sparkles },
    { label: 'My bookings', to: '/my-bookings', icon: CalendarCheck },
  ],
  WORKER: [
    { label: 'Overview', to: '/worker/dashboard', icon: LayoutGrid },
    { label: 'Equity', to: '/worker/equity', icon: Coins },
  ],
  COOP_ADMIN: [{ label: 'Case lookup', to: '/admin', icon: Scale }],
}

export const PUBLIC_NAV_ITEMS: NavItem[] = []

/** Where each role lands after signing in. */
export const ROLE_HOME: Record<Role, string> = {
  CUSTOMER: '/workers',
  WORKER: '/worker/dashboard',
  COOP_ADMIN: '/admin',
}

/** Workers and admins get a sidebar; customers browse a marketplace with top navigation only. */
export const hasSidebar = (role: Role) => role !== 'CUSTOMER'
