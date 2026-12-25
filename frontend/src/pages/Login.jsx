import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, Lock, Mail, Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(email.trim(), password)
      navigate('/', { replace: true })
    } catch (err) {
      if (err.response?.status === 401) {
        setError('Invalid email or password.')
      } else {
        setError(
          err.response?.data?.message ||
          'Unable to sign in. Please try again.'
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] px-4 py-8">

      <div className="w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--surface)] p-8 text-[var(--text-primary)] shadow-xl">

        {/* Branding */}
        <div className="mb-8 text-center">

          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent)] text-white shadow-md">
            <Building2 size={32} />
          </div>

          <h1 className="text-2xl font-bold">
            NestVantage
          </h1>

          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Real Estate Intelligence
          </p>

          <div className="mx-auto my-5 h-px w-16 bg-[var(--accent)]" />

          <p className="text-lg font-semibold">
            Welcome back
          </p>

          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Sign in to access your workspace
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium"
            >
              Email address
            </label>

            <div className="relative">
              <Mail
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--accent)]"
              />

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                autoComplete="username"
                required
                className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] py-3 pl-10 pr-4 text-sm text-[var(--input-text)] outline-none transition placeholder:opacity-60 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium"
            >
              Password
            </label>

            <div className="relative">
              <Lock
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--accent)]"
              />

              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] py-3 pl-10 pr-4 text-sm text-[var(--input-text)] outline-none transition placeholder:opacity-60 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--accent)] bg-[var(--surface-secondary)] px-4 py-3 text-sm text-[var(--text-primary)]"
            >
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Signing in...
              </>
            ) : (
              'Sign in'
            )}
          </button>

        </form>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-[var(--text-secondary)]">
          NestVantage · Smarter conversations. Better property decisions.
        </p>

      </div>
    </div>
  )
}

export default Login