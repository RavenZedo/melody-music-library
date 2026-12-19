import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import logoUrl from '../assets/melody-logo.svg'
import { useAuth } from '../hooks/useAuth'
import { getApiErrorMessage } from '../services/api'
import { validateLoginForm } from '../utilities/validators'

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = location.state?.from?.pathname || '/'

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    setServerError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validateLoginForm(form)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setSubmitting(true)
    setServerError('')
    try {
      const user = await login({
        email: form.email.trim(),
        password: form.password,
      })
      toast.success(`Welcome back, ${user.name}`)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Invalid email or password'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0b0d10] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800/90 bg-[#12151a] p-7 shadow-2xl sm:p-8">
        <div className="mb-7 flex flex-col items-center text-center">
          <img src={logoUrl} alt="Melody logo" className="mb-3 h-12 w-12 rounded-xl" />
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
            Sign in to Melody
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Access your personal music library and custom playlists
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-zinc-200">
              Email address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange('email')}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-zinc-800 bg-[#0c0f13] py-2.5 pr-3.5 pl-10 text-sm text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-sm font-medium text-zinc-200"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange('password')}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-zinc-800 bg-[#0c0f13] py-2.5 pr-10 pl-10 text-sm text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:text-zinc-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="mt-6 space-y-3 border-t border-zinc-800 pt-5 text-center text-sm">
          <p className="text-zinc-400">
            New to Melody?{' '}
            <Link to="/register" className="font-semibold text-emerald-400 hover:underline">
              Create an account
            </Link>
          </p>
          <p>
            <Link
              to="/explore"
              className="text-xs font-medium text-zinc-400 transition hover:text-zinc-200"
            >
              Browse demo music library without signing in &rarr;
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
