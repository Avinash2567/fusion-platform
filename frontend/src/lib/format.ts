const CURRENCY = (import.meta.env.VITE_CURRENCY as string | undefined) ?? 'INR'

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: CURRENCY, maximumFractionDigits: 2 })
const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
const dateOnly = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' })

export const formatMoney = (amount: number) => money.format(amount)

/** Backend LocalDateTime strings carry no zone, so they parse as local time. */
export const formatDateTime = (value: string) => dateTime.format(new Date(value))
export const formatDate = (value: string) => dateOnly.format(new Date(value))

/** Converts an <input type="datetime-local"> value ("2026-10-10T10:00") to the backend format. */
export const toApiDateTime = (localValue: string) => (localValue.length === 16 ? `${localValue}:00` : localValue)
const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

export function formatINR(amount: number): string {
  return inrFormatter.format(amount);
}
