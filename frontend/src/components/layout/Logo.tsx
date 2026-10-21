import { Link } from 'react-router-dom'

export function LogoMark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx="12" cy="16" r="9" fill="#2F378F" />
      <circle cx="20" cy="16" r="9" fill="#6A78D6" fillOpacity="0.85" />
    </svg>
  )
}

export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="flex items-center gap-2 rounded-md" aria-label="FUSION home">
      <LogoMark />
      <span className="text-lg font-bold tracking-tight text-ink-900">FUSION</span>
    </Link>
  )
}
