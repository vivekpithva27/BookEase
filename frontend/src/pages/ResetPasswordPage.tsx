import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { AuthLayout } from '../components/auth/AuthLayout.tsx'
import { Button, Input, Spinner } from '../components/common/index.ts'
import { ApiClientError } from '../services/api.ts'
import { resetPassword, verifyResetToken } from '../services/authService.ts'

export interface ResetPasswordPageProps {
  onNavigate: (path: string) => void
}

type TokenStatus = 'checking' | 'valid' | 'invalid'

export function ResetPasswordPage({ onNavigate }: ResetPasswordPageProps) {
  const token = new URLSearchParams(window.location.search).get('token') ?? ''

  const [tokenStatus, setTokenStatus] = useState<TokenStatus>(
    token.length >= 16 ? 'checking' : 'invalid',
  )
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [completed, setCompleted] = useState(false)

  useEffect(() => {
    if (token.length < 16) {
      return
    }

    let mounted = true
    verifyResetToken(token)
      .then((res) => {
        if (mounted) {
          setTokenStatus(res.data.valid ? 'valid' : 'invalid')
        }
      })
      .catch(() => {
        if (mounted) {
          setTokenStatus('invalid')
        }
      })

    return () => {
      mounted = false
    }
  }, [token])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const errors: Record<string, string> = {}

    if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.'
    } else if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      errors.password = 'Use uppercase, lowercase letters, and at least one number.'
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      await resetPassword({ token, password, confirmPassword })
      setCompleted(true)
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message)
        if (err.errors) {
          setFieldErrors(err.errors)
        }
      } else {
        setError('Unable to reset password. Please request a new link.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      description="Choose a strong new password for your BookEase account."
      onBackHome={() => onNavigate('/')}
      footer={
        <>
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="cursor-pointer font-semibold text-primary hover:text-primary-hover"
          >
            Back to Login
          </button>
        </>
      }
    >
      {tokenStatus === 'checking' && (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <Spinner size="lg" label="Verifying reset token" />
          <p className="text-sm text-text-secondary">
            Verifying your password reset link...
          </p>
        </div>
      )}

      {tokenStatus === 'invalid' && !completed && (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-soft px-3.5 py-3 text-sm text-danger-text"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              This password reset link is invalid or has expired. Please request a
              new reset email.
            </span>
          </div>
          <Button
            fullWidth
            onClick={() => onNavigate('/forgot-password')}
          >
            Request New Reset Link
          </Button>
        </div>
      )}

      {completed && (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-success-border bg-success-soft px-3.5 py-3 text-sm text-success-text"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Your password has been updated. All previous sessions were signed out
              for security.
            </span>
          </div>
          <Button fullWidth onClick={() => onNavigate('/login')}>
            Log In with New Password
          </Button>
        </div>
      )}

      {tokenStatus === 'valid' && !completed && (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-soft px-3.5 py-3 text-sm text-danger-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <Input
            label="New password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="new-password"
            placeholder="Min 8 chars, upper, lower & number"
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

          <Input
            label="Confirm new password"
            type={showPassword ? 'text' : 'password'}
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value)
              if (fieldErrors.confirmPassword)
                setFieldErrors((p) => ({ ...p, confirmPassword: '' }))
            }}
            error={fieldErrors.confirmPassword}
            leftIcon={<Lock className="h-4 w-4" />}
            required
          />

          <Button type="submit" fullWidth size="lg" loading={submitting}>
            {submitting ? 'Updating password...' : 'Update Password'}
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
