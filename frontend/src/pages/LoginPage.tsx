import { AlertCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { AuthLayout } from '../components/auth/AuthLayout.tsx'
import { Button, Input } from '../components/common/index.ts'
import { useAuth } from '../hooks/useAuth.ts'
import { useToast } from '../hooks/useToast.ts'
import { ApiClientError } from '../services/api.ts'
import { ROLE_DASHBOARD_ROUTES } from '../types/auth.ts'

export interface LoginPageProps {
  onNavigate: (path: string) => void
}

export function LoginPage({ onNavigate }: LoginPageProps) {
  const { login } = useAuth()
  const { addToast } = useToast()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const validate = (): boolean => {
    const errors: Record<string, string> = {}
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address.'
    }
    if (!password) {
      errors.password = 'Password is required.'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    if (!validate()) return

    setSubmitting(true)
    try {
      const user = await login({
        email: email.trim().toLowerCase(),
        password,
        rememberMe,
      })
      addToast({
        variant: 'success',
        title: `Welcome back, ${user.fullName}`,
      })
      onNavigate(ROLE_DASHBOARD_ROUTES[user.role])
    } catch (error) {
      if (error instanceof ApiClientError) {
        setFormError(error.message)
        if (error.errors) {
          setFieldErrors(error.errors)
        }
      } else {
        setFormError('Unable to log in. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      description="Log in to manage your BookEase appointments, staff, and schedules."
      onBackHome={() => onNavigate('/')}
      footer={
        <>
          Don&apos;t have an account?{' '}
          <button
            type="button"
            onClick={() => onNavigate('/register')}
            className="cursor-pointer font-semibold text-primary hover:text-primary-hover"
          >
            Create an account
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-soft px-3.5 py-3 text-sm text-danger-text"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <Input
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }))
          }}
          error={fieldErrors.email}
          leftIcon={<Mail className="h-4 w-4" />}
          required
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }))
          }}
          error={fieldErrors.password}
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="cursor-pointer text-text-muted transition-colors hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          }
          required
        />

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-text-secondary select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <span>Remember me for 30 days</span>
          </label>

          <button
            type="button"
            onClick={() => onNavigate('/forgot-password')}
            className="cursor-pointer text-xs font-medium text-primary hover:text-primary-hover"
          >
            Forgot password?
          </button>
        </div>

        <Button type="submit" fullWidth size="lg" loading={submitting}>
          {submitting ? 'Signing in...' : 'Log In'}
        </Button>
      </form>
    </AuthLayout>
  )
}
