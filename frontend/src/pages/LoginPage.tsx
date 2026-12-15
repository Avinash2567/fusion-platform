import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, BriefcaseBusiness, Eye, EyeOff, Lock, Mail, ShieldCheck, Users, Wrench } from 'lucide-react'
import { ApiError } from '@/api/client'
import type { Role } from '@/api/types'
import { useAuth } from '@/auth/AuthContext'
import { ROLE_HOME } from '@/components/layout/navConfig'

const roleOptions: { role: Role; label: string; hint: string; icon: typeof Users }[] = [
  { role: 'CUSTOMER', label: 'Customer', hint: 'Book trusted local help and manage your service requests.', icon: Users },
  { role: 'WORKER', label: 'Worker', hint: 'Manage your work, bookings, and cooperative equity.', icon: BriefcaseBusiness },
  { role: 'COOP_ADMIN', label: 'Admin', hint: 'Restricted tools for authorized cooperative administrators.', icon: ShieldCheck },
]

export function LoginPage() {
  const { login, notice } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from

  const [role, setRole] = useState<Role>('CUSTOMER')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setFormError('Enter a valid email address.')
      return
    }
    if (!password) {
      setFormError('Enter your password.')
      return
    }

    setSubmitting(true)
    try {
      const session = await login({ email: email.trim(), password }, role)
      if (session.role !== role) {
        setFormError(
          `This account is registered as ${roleOptions.find((option) => option.role === session.role)?.label ?? session.role}. Select that role to sign in.`,
        )
        return
      }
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

  const activeRole = roleOptions.find((option) => option.role === role)!
  const ActiveIcon = activeRole.icon

  return (
    <main className="min-h-[calc(100vh_-_14rem)] bg-auth-obsidian px-4 py-8 text-white sm:px-8 sm:py-12">
      <div className="mx-auto grid min-h-[75vh] max-w-6xl overflow-hidden rounded-[2rem] border border-auth-glass-border bg-white/[0.03] shadow-2xl shadow-black/30 backdrop-blur-xl lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative flex flex-col justify-between overflow-hidden p-8 sm:p-12 lg:p-14">
          <div className="absolute -left-24 -top-24 size-80 rounded-full bg-auth-indigo/20 blur-3xl" />
          <div className="absolute -bottom-28 right-0 size-80 rounded-full bg-auth-violet/20 blur-3xl" />
          <div className="relative">
            <Link to="/" className="inline-flex items-center gap-3 text-white">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-auth-indigo text-white shadow-lg shadow-auth-indigo/20">
                <Wrench className="size-5" aria-hidden="true" />
              </span>
              <span className="text-xl font-extrabold tracking-[0.18em]">FUSION</span>
            </Link>
            <div className="mt-16 max-w-lg lg:mt-24">
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-auth-violet">Work together. Grow together.</p>
              <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
                A stronger local economy starts here.
              </h1>
              <p className="mt-5 max-w-md text-base leading-7 text-white/65">
                Connect with trusted neighbors, build meaningful work, and share in the value your community creates.
              </p>
            </div>
          </div>
          <div className="relative mt-12 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-auth-glass-border bg-white/[0.04] p-4">
              <Users className="size-5 text-auth-indigo" aria-hidden="true" />
              <p className="mt-3 font-semibold">People-powered</p>
              <p className="mt-1 text-sm text-white/55">A platform built around real community needs.</p>
            </div>
            <div className="rounded-2xl border border-auth-glass-border bg-white/[0.04] p-4">
              <ShieldCheck className="size-5 text-auth-violet" aria-hidden="true" />
              <p className="mt-3 font-semibold">Protected by design</p>
              <p className="mt-1 text-sm text-white/55">Secure access for every role in the cooperative.</p>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center border-t border-auth-glass-border bg-black/10 p-5 sm:p-10 lg:border-l lg:border-t-0">
          <div className="w-full max-w-md">
            <header className="mb-7">
              <p className="text-sm font-medium text-auth-violet">Welcome back</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight">Sign in to FUSION</h2>
              <p className="mt-2 text-sm text-white/55">Choose the account type you want to access.</p>
            </header>

            {notice && (
              <div role="status" className="mb-5 rounded-xl border border-auth-glass-border bg-white/[0.05] p-3 text-sm text-white/80">
                {notice}
              </div>
            )}

            <div role="tablist" aria-label="Account role" className="grid grid-cols-3 gap-1 rounded-2xl border border-auth-glass-border bg-black/20 p-1.5">
              {roleOptions.map((option) => {
                const Icon = option.icon
                const selected = role === option.role
                return (
                  <button
                    key={option.role}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => {
                      setRole(option.role)
                      setFormError(null)
                    }}
                    className={`relative flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition sm:text-sm ${
                      selected ? 'bg-white/10 text-white shadow-sm' : 'text-white/55 hover:text-white/90'
                    }`}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {option.label}
                    {option.role === 'COOP_ADMIN' && (
                      <span className="absolute -right-1 -top-2 rounded-full bg-auth-amber px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-black">
                        SECURE
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            <div className="mt-4 flex items-start gap-2 text-sm text-white/60">
              <ActiveIcon className="mt-0.5 size-4 shrink-0 text-auth-violet" aria-hidden="true" />
              <p>{activeRole.hint}</p>
            </div>

            {formError && (
              <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-500/10 p-3.5 text-sm text-red-100">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-300" aria-hidden="true" />
                <p>{formError}</p>
              </div>
            )}

            <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-white/80">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/40" aria-hidden="true" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="w-full rounded-xl border border-auth-glass-border bg-white/[0.04] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-auth-indigo focus:ring-2 focus:ring-auth-indigo/25"
                    placeholder="you@example.com"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-white/80">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/40" aria-hidden="true" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="w-full rounded-xl border border-auth-glass-border bg-white/[0.04] py-3 pl-10 pr-12 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-auth-indigo focus:ring-2 focus:ring-auth-indigo/25"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-auth-indigo px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-auth-indigo/20 transition hover:bg-auth-violet disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Signing in…' : 'Sign In'}
                {!submitting && <ArrowRight className="size-4" aria-hidden="true" />}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-white/55">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="font-semibold text-auth-violet hover:text-white">Create one</Link>
            </p>
            <p className="mt-6 flex items-center justify-center gap-2 text-xs text-white/40">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Secure sign-in for the FUSION community
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
