import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'

export function Footer() {
  return (
    <footer className="w-full bg-surface-container-low border-t border-outline-variant/30 shadow-[0_-1px_6px_rgba(41,45,41,0.03)]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-6">
        {/* Top Header Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-lg tracking-tight uppercase text-on-surface">FUSION</span>
            <span className="w-2 h-2 rounded-full bg-primary-container mb-0.5"></span>
            <span className="text-sm text-on-surface-variant ml-3">Skilled Trades &amp; Architectural Craft</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-sm font-medium">
            <Link to="/workers" className="text-on-surface-variant hover:text-on-surface transition-colors">
              Find Workers
            </Link>
            <Link to="/find-help" className="text-on-surface-variant hover:text-on-surface transition-colors">
              Find Help
            </Link>
            <Link to="/my-bookings" className="text-on-surface-variant hover:text-on-surface transition-colors">
              My Bookings
            </Link>
          </div>
        </div>

        {/* Guild Trade Escrow Banner */}
        <div className="p-4 bg-surface-container rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShieldCheck className="size-5 text-primary-container shrink-0" aria-hidden />
            <p className="text-sm text-on-surface-variant">
              All bookings protected with Guild Trade Escrow. Payment disbursed only upon verified completion.
            </p>
          </div>
          <span className="text-xs uppercase tracking-wider text-on-surface-variant font-semibold shrink-0">
            Bonded &amp; Insured Platform
          </span>
        </div>

        {/* Legal & Subline */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-on-surface-variant pt-1">
          <p>© {new Date().getFullYear()} FUSION Trades Marketplace. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Cooperative Platform for Household and Community Services</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
