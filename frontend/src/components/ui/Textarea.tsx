import { useId, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import { Field, controlClass, describedBy } from './Field'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  hint?: string
  error?: string
}

export function Textarea({ label, hint, error, className, id, required, maxLength, value, ...rest }: TextareaProps) {
  const autoId = useId()
  const areaId = id ?? autoId
  const length = typeof value === 'string' ? value.length : undefined
  return (
    <Field id={areaId} label={label} hint={hint} error={error} required={required}>
      <textarea
        id={areaId}
        required={required}
        maxLength={maxLength}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(areaId, error, hint)}
        className={cn(controlClass(!!error), 'min-h-28 resize-y py-2.5', className)}
        {...rest}
      />
      {maxLength !== undefined && length !== undefined && (
        <p className="mt-1 text-right text-xs text-ink-500">
          {length}/{maxLength}
        </p>
      )}
    </Field>
  )
}
