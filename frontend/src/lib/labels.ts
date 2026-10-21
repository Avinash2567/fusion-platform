import type { Role, SkillCategory } from '@/api/types'

export const ROLE_LABEL: Record<Role, string> = {
  CUSTOMER: 'Customer',
  WORKER: 'Worker',
  COOP_ADMIN: 'Co-op admin',
}

export const SKILL_LABEL: Record<SkillCategory, string> = {
  ELECTRICIAN: 'Electrician',
  PLUMBER: 'Plumber',
  CARPENTER: 'Carpenter',
  CLEANING: 'Cleaning',
}
