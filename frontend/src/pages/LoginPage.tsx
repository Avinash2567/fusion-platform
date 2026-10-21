import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Shield,
  ShieldCheck,
  Wrench,
  X,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { ApiError } from '@/api/client'
import { useAuth } from '@/auth/AuthContext'
import { ROLE_HOME } from '@/components/layout/navConfig'

export function LoginPage() {
  const { login, notice } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)

  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const next: typeof errors = {}
    if (!email.trim()) next.email = 'Enter your email address.'
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter a valid email address.'
    if (!password) next.password = 'Enter your password.'
    setErrors(next)
    setFormError(null)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      const session = await login({ email: email.trim(), password })
      navigate(from ?? ROLE_HOME[session.role], { replace: true })
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setFormError('Invalid credentials. Please verify your email and password.')
      } else {
        setFormError(error instanceof ApiError ? error.message : 'Something went wrong. Try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full min-h-[calc(100vh-14rem)] flex flex-col items-center justify-center px-4 py-8 sm:py-16">
      {/* Main Card Container */}
      <div className="w-full max-w-md bg-surface-container-lowest rounded-2xl shadow-xl shadow-on-surface/5 p-6 sm:p-8 relative transition-all duration-300 border border-outline-variant/30">
        {/* Top Aesthetic Accent Line */}
        <div className="absolute top-0 left-8 right-8 h-[3px] bg-gradient-to-r from-transparent via-primary to-transparent rounded-full opacity-60"></div>

        {/* Brand Header */}
        <header className="text-center mb-6">
          <div className="inline-flex items-center justify-center gap-2 mb-3">
            <span className="h-8 w-8 rounded-lg bg-primary text-on-primary flex items-center justify-center shadow-xs">
              <Wrench className="size-4" aria-hidden />
            </span>
            <span className="font-bold text-lg tracking-tight text-primary uppercase">FUSION</span>
          </div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight mb-2">Welcome back</h1>
          <p className="text-sm text-on-surface-variant max-w-xs mx-auto">
            Sign in to manage your bookings, messages, and project milestones.
          </p>
        </header>

        {/* Notice Banner (Session expiry or redirect message) */}
        {notice && (
          <div className="mb-5 p-3.5 bg-secondary-container text-on-secondary-fixed-variant rounded-xl flex items-start gap-2.5 text-xs sm:text-sm">
            <ShieldCheck className="size-4 shrink-0 mt-0.5 text-primary" aria-hidden />
            <span>{notice}</span>
          </div>
        )}

        {/* Form Error Banner */}
        {formError && (
          <div
            role="alert"
            className="mb-5 p-3.5 bg-error-container text-on-error-container rounded-xl flex items-start justify-between gap-3 text-xs sm:text-sm"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="size-4 shrink-0 mt-0.5 text-error" aria-hidden />
              <div>
                <p className="font-semibold text-on-error-container">Authentication failed</p>
                <p className="text-on-error-container/90 mt-0.5">{formError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFormError(null)}
              aria-label="Dismiss error"
              className="text-on-error-container hover:opacity-75 p-0.5"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        {/* Authentication Form */}
        <form onSubmit={onSubmit} noValidate className="space-y-4 sm:space-y-5">
          {/* Email Field */}
          <div>
            <label className="block text-xs sm:text-sm font-semibold text-on-surface mb-1.5" htmlFor="email">
              Email address
            </label>
            <div className="relative rounded-xl">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-secondary">
                <Mail className="size-4" aria-hidden />
              </div>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex.morgan@example.com"
                className={`w-full pl-10 pr-4 py-2.5 bg-surface-container-low text-on-surface text-sm rounded-xl border ${
                  errors.email ? 'border-error' : 'border-outline-variant/40'
                } placeholder:text-secondary/70 focus:outline-none focus:border-primary focus:bg-surface-container transition-colors`}
              />
            </div>
            {errors.email && (
              <p className="flex items-center gap-1.5 mt-1.5 text-error text-xs">
                <AlertCircle className="size-3.5" aria-hidden />
                <span>{errors.email}</span>
              </p>
            )}
          </div>

          {/* Password Field */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs sm:text-sm font-semibold text-on-surface" htmlFor="password">
                Password
              </label>
              <Link
                to="/register"
                className="text-xs text-primary hover:text-primary-container transition-colors font-semibold"
              >
                Need help?
              </Link>
            </div>
            <div className="relative rounded-xl">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-secondary">
                <Lock className="size-4" aria-hidden />
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className={`w-full pl-10 pr-11 py-2.5 bg-surface-container-low text-on-surface text-sm rounded-xl border ${
                  errors.password ? 'border-error' : 'border-outline-variant/40'
                } placeholder:text-secondary/70 focus:outline-none focus:border-primary focus:bg-surface-container transition-colors`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-secondary hover:text-on-surface transition-colors"
              >
                {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
              </button>
            </div>
            {errors.password && (
              <p className="flex items-center gap-1.5 mt-1.5 text-error text-xs">
                <AlertCircle className="size-3.5" aria-hidden />
                <span>{errors.password}</span>
              </p>
            )}
          </div>

          {/* Remember Me Checkbox */}
          <div className="flex items-center justify-between pt-0.5">
            <label className="flex items-center gap-2.5 cursor-pointer select-none group">
              <input
                id="remember-me"
                name="remember"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
              />
              <span className="text-xs text-on-surface-variant group-hover:text-on-surface transition-colors">
                Remember this device for 30 days
              </span>
            </label>
          </div>

          {/* Action Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-6 rounded-xl text-sm font-semibold bg-primary text-on-primary hover:bg-primary-container active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-70 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="size-4" aria-hidden />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Card Footer */}
        <div className="mt-6 pt-5 bg-surface-container-low -mx-6 -mb-6 sm:-mx-8 sm:-mb-8 p-6 sm:p-8 rounded-b-2xl border-t border-outline-variant/30 text-center">
          <p className="text-xs sm:text-sm text-on-surface-variant">
            Don't have a FUSION account?
            <Link
              to="/register"
              className="font-semibold text-primary hover:text-primary-container ml-1.5 inline-flex items-center transition-colors"
            >
              Register as a customer
              <ChevronRight className="size-4 ml-0.5" aria-hidden />
            </Link>
          </p>
          <div className="flex items-center justify-center gap-1.5 text-secondary text-[11px] sm:text-xs pt-3">
            <ShieldCheck className="size-3.5 text-primary" aria-hidden />
            <span>Secure TLS encrypted authentication • FUSION Platform Services</span>
          </div>
        </div>
      </div>

      {/* Guild Guarantee Micro-Badge */}
      <aside aria-label="Security guarantee" className="mt-6 flex items-center gap-2 px-4 py-2 bg-surface-container rounded-full text-secondary text-xs border border-outline-variant/20">
        <Shield className="size-3.5 text-primary" aria-hidden />
        <span>Protected by 256-bit Bank Grade Trade Protection Protocol</span>
      </aside>
    </div>
  )
}

