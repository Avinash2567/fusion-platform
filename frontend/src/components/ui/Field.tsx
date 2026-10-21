import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export const controlClass = (invalid?: boolean) =>
  cn(
    'block w-full rounded-md border bg-white px-3 text-sm text-ink-900 placeholder:text-ink-400',
    'disabled:cursor-not-allowed disabled:bg-ink-100 disabled:text-ink-500',
    invalid ? 'border-red-500' : 'border-ink-300 hover:border-ink-400 focus:border-brand-600',
  )

interface FieldProps {
  id: string
  label: string
  hint?: string
  error?: string
  required?: boolean
  children: ReactNode
}

export function Field({ id, label, hint, error, required, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-800">
        {label}
        {required && <span className="text-red-600" aria-hidden> *</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-500">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export const describedBy = (id: string, error?: string, hint?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined
