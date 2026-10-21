import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Handshake,
  Loader2,
  Lock,
  Mail,
  Phone,
  Shield,
  ShieldCheck,
  User,
  UserCheck,
  X,
} from 'lucide-react'
import { ApiError } from '@/api/client'
import { useAuth } from '@/auth/AuthContext'
import { ROLE_HOME } from '@/components/layout/navConfig'

// Same rules as the backend's RegisterRequest validation.
const PHONE_PATTERN = /^[+]?[0-9\s\-()]{7,20}$/
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/

type Errors = Partial<Record<'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword' | 'terms', string>>

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(true)

  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [conflictEmail, setConflictEmail] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const set = (key: keyof typeof form) => (event: ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }))

  /* Evaluate password security rating */
  const passwordLength = form.password.length
  const hasMixedChars = /[a-zA-Z]/.test(form.password) && /[0-9]/.test(form.password)
  const hasSymbols = /[^a-zA-Z0-9]/.test(form.password)

  let strengthLabel = 'Too short'
  let strengthScore = 0
  if (passwordLength >= 6) {
    strengthScore = 1
    strengthLabel = 'Fair'
    if (passwordLength >= 8 && hasMixedChars) {
      strengthScore = 2
      strengthLabel = 'Good'
      if (hasSymbols || passwordLength >= 12) {
        strengthScore = 3
        strengthLabel = 'Strong'
      }
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const next: Errors = {}
    if (!form.fullName.trim()) next.fullName = 'Enter your full name.'
    if (!form.email.trim()) next.email = 'Enter your email address.'
    else if (!EMAIL_PATTERN.test(form.email.trim())) next.email = 'Enter a valid email address.'
    if (!form.phone.trim()) next.phone = 'Enter your phone number.'
    else if (!PHONE_PATTERN.test(form.phone.trim()))
      next.phone = 'Use 7 to 20 digits. You can include +, spaces, - and brackets.'
    if (form.password.length < 6) next.password = 'Use at least 6 characters.'
    if (form.confirmPassword && form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match.'
    }
    if (!termsAccepted) {
      next.terms = 'You must accept the terms to open a customer account.'
    }

    setErrors(next)
    setFormError(null)
    setConflictEmail(null)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      const session = await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      })
      navigate(from ?? ROLE_HOME[session.role], { replace: true })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setConflictEmail(form.email.trim())
        setErrors({ email: 'An account with this email already exists.' })
      } else {
        if (error instanceof ApiError && error.fieldErrors) {
          setErrors((current) => ({ ...current, ...error.fieldErrors }))
        }
        setFormError(error instanceof ApiError ? error.message : 'Something went wrong. Try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full min-h-[calc(100vh-14rem)] flex flex-col items-center justify-center px-4 py-8 sm:py-16">
      {/* Main Registration Card */}
      <div className="w-full max-w-2xl bg-surface-container-lowest rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden border border-outline-variant/30">
        {/* Top Decorative Craft Element */}
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-primary via-primary-container to-secondary"></div>

        {/* Header & Brand Presentation */}
        <div className="flex flex-col items-center text-center max-w-xl mx-auto mb-8">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-10 h-10 rounded-2xl bg-primary flex items-center justify-center text-on-primary shadow-xs">
              <Handshake className="size-5" aria-hidden />
            </div>
            <div className="text-left">
              <span className="font-bold text-lg tracking-tight text-on-surface leading-none block">FUSION</span>
              <span className="text-[10px] text-secondary tracking-widest uppercase font-semibold">
                Verified Trade Guild
              </span>
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-on-surface mb-2">Create your customer account</h1>
          <p className="text-sm text-on-surface-variant max-w-md">
            Book skilled local tradespeople with transparent pricing, guaranteed standards, and milestone escrow.
          </p>

          {/* Customer Role Strict Clarification Notice */}
          <div className="mt-5 w-full bg-surface-container-low rounded-2xl p-4 flex flex-col sm:flex-row items-center sm:items-start text-left gap-3.5 border border-outline-variant/30">
            <div className="shrink-0 size-8 rounded-full bg-secondary-container flex items-center justify-center text-primary mt-0.5">
              <ShieldCheck className="size-4" aria-hidden />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary-container text-primary text-xs font-semibold mb-1">
                Customer Account
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Designated for booking, escrow payments, and home service project tracking. Looking to offer services?
                Trade guild application is required for worker accreditation.
              </p>
            </div>
          </div>
        </div>

        {/* Backend Conflict Alert Banner */}
        {conflictEmail && (
          <div className="mb-6 rounded-2xl bg-error-container text-on-error-container p-4 flex items-start gap-3">
            <AlertCircle className="size-5 text-error shrink-0 mt-0.5" aria-hidden />
            <div className="flex-1 text-xs sm:text-sm">
              <h4 className="font-semibold text-on-error-container">Account Conflict Encountered</h4>
              <p className="text-on-error-container/90 mt-0.5">
                An account with the email <strong>{conflictEmail}</strong> already exists. Please{' '}
                <Link to="/login" className="underline font-semibold text-on-error-container hover:opacity-80">
                  log in to proceed
                </Link>
                .
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConflictEmail(null)}
              aria-label="Dismiss banner"
              className="text-on-error-container hover:opacity-75 p-0.5"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        {/* Form Error Alert */}
        {formError && !conflictEmail && (
          <div className="mb-6 rounded-2xl bg-error-container text-on-error-container p-4 flex items-start justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="size-5 text-error shrink-0 mt-0.5" aria-hidden />
              <span>{formError}</span>
            </div>
            <button
              type="button"
              onClick={() => setFormError(null)}
              aria-label="Dismiss banner"
              className="text-on-error-container hover:opacity-75 p-0.5"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        {/* Registration Form Body */}
        <form onSubmit={onSubmit} noValidate className="space-y-5 max-w-2xl mx-auto">
          {/* Full Name Field */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs sm:text-sm font-semibold text-on-surface" htmlFor="fullName">
                Full Name
              </label>
              <span className="text-xs text-secondary">Required</span>
            </div>
            <div className="relative">
              <input
                id="fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                value={form.fullName}
                onChange={set('fullName')}
                placeholder="e.g. Eleanor Vance"
                className={`w-full px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-sm border ${
                  errors.fullName ? 'border-error' : 'border-outline-variant/40'
                } placeholder:text-outline focus:outline-none focus:border-primary focus:bg-surface-container transition-all`}
              />
              <User className="size-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-outline pointer-events-none" />
            </div>
            {errors.fullName && (
              <p className="flex items-center gap-1.5 text-error text-xs">
                <AlertCircle className="size-3.5" aria-hidden />
                <span>{errors.fullName}</span>
              </p>
            )}
          </div>

          {/* Email & Phone Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {/* Email Field */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs sm:text-sm font-semibold text-on-surface" htmlFor="email">
                  Email Address
                </label>
                <span className="text-xs text-secondary">Required</span>
              </div>
              <div className="relative">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={set('email')}
                  placeholder="eleanor@example.com"
                  className={`w-full px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-sm border ${
                    errors.email ? 'border-error' : 'border-outline-variant/40'
                  } placeholder:text-outline focus:outline-none focus:border-primary focus:bg-surface-container transition-all`}
                />
                <Mail className="size-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-outline pointer-events-none" />
              </div>
              {errors.email && (
                <p className="flex items-center gap-1.5 text-error text-xs">
                  <AlertCircle className="size-3.5" aria-hidden />
                  <span>{errors.email}</span>
                </p>
              )}
            </div>

            {/* Phone Number Field */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs sm:text-sm font-semibold text-on-surface" htmlFor="phone">
                  Phone Number
                </label>
                <span className="text-xs text-secondary">Milestone SMS</span>
              </div>
              <div className="relative">
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={set('phone')}
                  placeholder="(503) 555-0192"
                  className={`w-full px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-sm border ${
                    errors.phone ? 'border-error' : 'border-outline-variant/40'
                  } placeholder:text-outline focus:outline-none focus:border-primary focus:bg-surface-container transition-all`}
                />
                <Phone className="size-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-outline pointer-events-none" />
              </div>
              {errors.phone ? (
                <p className="flex items-center gap-1.5 text-error text-xs">
                  <AlertCircle className="size-3.5" aria-hidden />
                  <span>{errors.phone}</span>
                </p>
              ) : (
                <p className="text-[11px] text-on-surface-variant">Used for booking notifications and milestone alerts</p>
              )}
            </div>
          </div>

          {/* Password & Confirm Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 pt-1">
            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs sm:text-sm font-semibold text-on-surface" htmlFor="password">
                  Password
                </label>
                <span className="text-xs text-secondary">Min 6 chars</span>
              </div>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={set('password')}
                  placeholder="Minimum 6 characters"
                  className={`w-full px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-sm border ${
                    errors.password ? 'border-error' : 'border-outline-variant/40'
                  } placeholder:text-outline focus:outline-none focus:border-primary focus:bg-surface-container transition-all`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface transition-colors"
                >
                  {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                </button>
              </div>

              {/* Password Strength Meter */}
              {form.password.length > 0 && (
                <div className="mt-1 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-on-surface-variant text-[11px]">Security Rating:</span>
                    <span
                      className={`font-semibold text-[11px] ${
                        strengthScore === 3 ? 'text-primary' : strengthScore === 2 ? 'text-secondary' : 'text-amber-600'
                      }`}
                    >
                      {strengthLabel}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-container-high rounded-full overflow-hidden flex gap-1">
                    <div
                      className={`h-full w-1/3 rounded-full transition-all duration-300 ${
                        strengthScore >= 1 ? 'bg-primary' : 'bg-surface-container-highest'
                      }`}
                    ></div>
                    <div
                      className={`h-full w-1/3 rounded-full transition-all duration-300 ${
                        strengthScore >= 2 ? 'bg-primary' : 'bg-surface-container-highest'
                      }`}
                    ></div>
                    <div
                      className={`h-full w-1/3 rounded-full transition-all duration-300 ${
                        strengthScore >= 3 ? 'bg-primary' : 'bg-surface-container-highest'
                      }`}
                    ></div>
                  </div>
                </div>
              )}

              {errors.password && (
                <p className="flex items-center gap-1.5 text-error text-xs">
                  <AlertCircle className="size-3.5" aria-hidden />
                  <span>{errors.password}</span>
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs sm:text-sm font-semibold text-on-surface" htmlFor="confirmPassword">
                  Confirm Password
                </label>
                <span className="text-xs text-secondary">Match</span>
              </div>
              <div className="relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={set('confirmPassword')}
                  placeholder="Re-enter password"
                  className={`w-full px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-sm border ${
                    errors.confirmPassword ? 'border-error' : 'border-outline-variant/40'
                  } placeholder:text-outline focus:outline-none focus:border-primary focus:bg-surface-container transition-all`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface transition-colors"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="size-4" aria-hidden />
                  ) : (
                    <Eye className="size-4" aria-hidden />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="flex items-center gap-1.5 text-error text-xs">
                  <AlertCircle className="size-3.5" aria-hidden />
                  <span>{errors.confirmPassword}</span>
                </p>
              )}
            </div>
          </div>

          {/* Terms and Privacy Checkbox */}
          <div className="pt-2">
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                id="terms"
                name="terms"
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-1 w-4 h-4 rounded accent-primary text-primary cursor-pointer"
              />
              <span className="text-xs sm:text-sm text-on-surface-variant leading-snug">
                I agree to FUSION's Terms of Service, Customer Code of Conduct, and Escrow Booking Agreements.
              </span>
            </label>
            {errors.terms && (
              <p className="flex items-center gap-1.5 text-error text-xs mt-1 ml-7">
                <AlertCircle className="size-3.5" aria-hidden />
                <span>{errors.terms}</span>
              </p>
            )}
          </div>

          {/* Primary Action Button */}
          <div className="pt-3">
            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold text-sm shadow-md transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-70 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  <span>Creating Customer Account...</span>
                </>
              ) : (
                <>
                  <UserCheck className="size-4" aria-hidden />
                  <span>Create Customer Account</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Trust Badges & Guarantees Row */}
        <div className="mt-8 pt-6 bg-surface-container-low rounded-2xl p-4 flex flex-wrap items-center justify-around gap-4 text-center border border-outline-variant/30">
          <div className="flex items-center gap-2">
            <Shield className="size-4 text-primary" aria-hidden />
            <span className="text-xs font-semibold text-on-surface">FDIC-Insured Escrow</span>
          </div>
          <div className="w-1.5 h-1.5 rounded-full bg-outline-variant hidden sm:block"></div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden />
            <span className="text-xs font-semibold text-on-surface">Pre-Screened Craftsmen</span>
          </div>
          <div className="w-1.5 h-1.5 rounded-full bg-outline-variant hidden sm:block"></div>
          <div className="flex items-center gap-2">
            <Lock className="size-4 text-primary" aria-hidden />
            <span className="text-xs font-semibold text-on-surface">256-Bit SSL Protection</span>
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="mt-6 text-center">
          <p className="text-xs sm:text-sm text-on-surface-variant">
            Already have an account?
            <Link
              to="/login"
              className="text-xs sm:text-sm text-primary font-semibold hover:underline ml-1.5 inline-flex items-center gap-0.5 transition-colors"
            >
              Log In
              <ArrowRight className="size-3.5 ml-0.5" aria-hidden />
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

