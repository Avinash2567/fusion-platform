import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info'

const tones: Record<BadgeTone, { box: string; dot: string }> = {
  neutral: { box: 'bg-ink-100 text-ink-700', dot: 'bg-ink-400' },
  brand: { box: 'bg-brand-50 text-brand-800', dot: 'bg-brand-600' },
  success: { box: 'bg-emerald-50 text-emerald-800', dot: 'bg-emerald-600' },
  warning: { box: 'bg-amber-50 text-amber-800', dot: 'bg-amber-500' },
  danger: { box: 'bg-red-50 text-red-800', dot: 'bg-red-600' },
  info: { box: 'bg-sky-50 text-sky-800', dot: 'bg-sky-600' },
}

export function Badge({
  tone = 'neutral',
  dot = false,
  className,
  children,
}: {
  tone?: BadgeTone
  dot?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium',
        tones[tone].box,
        className,
      )}
    >
      {dot && <span className={cn('size-1.5 rounded-full', tones[tone].dot)} aria-hidden />}
      {children}
    </span>
  )
}
