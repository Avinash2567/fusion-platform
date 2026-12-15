import {
  CalendarCheck,
  Coins,
  CreditCard,
  BadgeCheck,
  BriefcaseBusiness,
  HeartHandshake,
  LayoutGrid,
  MessageSquare,
  Scale,
  Search,
  Settings,
  Sparkles,
  Star,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '@/api/types'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
}

export const NAV_ITEMS: Record<Role, NavItem[]> = {
  CUSTOMER: [
    { label: 'Find help', to: '/find-help', icon: Sparkles },
    { label: 'Find workers', to: '/workers', icon: Search },
    { label: 'My bookings', to: '/my-bookings', icon: CalendarCheck },
    { label: 'Payments', to: '/payments', icon: CreditCard },
    { label: 'Messages', to: '/messages', icon: MessageSquare },
    { label: 'Reviews', to: '/reviews', icon: Star },
    { label: 'Disputes', to: '/disputes', icon: Scale },
    { label: 'Profile', to: '/profile', icon: UserRound },
  ],
  WORKER: [
    { label: 'Overview', to: '/worker/dashboard', icon: LayoutGrid },
    { label: 'Jobs', to: '/worker/jobs', icon: BriefcaseBusiness },
    { label: 'Profile', to: '/worker/profile', icon: UserRound },
    { label: 'Certificates', to: '/worker/certificates', icon: BadgeCheck },
    { label: 'Equity', to: '/worker/equity', icon: Coins },
    { label: 'Reviews', to: '/worker/reviews', icon: Star },
    { label: 'Welfare fund', to: '/worker/welfare', icon: HeartHandshake },
    { label: 'Messages', to: '/messages', icon: MessageSquare },
  ],
  COOP_ADMIN: [
    { label: 'Executive console', to: '/admin', icon: LayoutGrid },
    { label: 'Workers', to: '/admin/workers', icon: BriefcaseBusiness },
    { label: 'Customers', to: '/admin/customers', icon: Users },
    { label: 'Verification', to: '/admin/verification', icon: BadgeCheck },
    { label: 'Services', to: '/admin/services', icon: Sparkles },
    { label: 'Bookings', to: '/admin/bookings', icon: CalendarCheck },
    { label: 'Payments', to: '/admin/payments', icon: CreditCard },
    { label: 'Disputes', to: '/admin/disputes', icon: Scale },
    { label: 'Welfare', to: '/admin/welfare', icon: HeartHandshake },
    { label: 'Analytics', to: '/admin/analytics', icon: LayoutGrid },
    { label: 'Policies', to: '/admin/policies', icon: Settings },
  ],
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
