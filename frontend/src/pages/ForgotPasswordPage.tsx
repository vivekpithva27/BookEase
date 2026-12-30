import { AlertCircle, CheckCircle2, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { AuthLayout } from '../components/auth/AuthLayout.tsx'
import { Button, Input } from '../components/common/index.ts'
import { ApiClientError } from '../services/api.ts'
import { requestPasswordReset } from '../services/authService.ts'

export interface ForgotPasswordPageProps {
  onNavigate: (path: string) => void
}

export function ForgotPasswordPage({ onNavigate }: ForgotPasswordPageProps) {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSuccessMessage(null)

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.')
      return
    }

    setSubmitting(true)
    try {
      const response = await requestPasswordReset(email.trim().toLowerCase())
      setSuccessMessage(response.message)
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message)
      } else {
        setError('Unable to process your request right now. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      description="Enter your email address and we will send instructions to reset your password."
      onBackHome={() => onNavigate('/')}
      footer={
        <>
          Remembered your password?{' '}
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
      {successMessage ? (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-success-border bg-success-soft px-3.5 py-3 text-sm text-success-text"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
          <p className="text-xs leading-relaxed text-text-secondary">
            In local development without SMTP configured, check the backend terminal
            output for the reset link.
          </p>
          <Button
            variant="outline"
            fullWidth
            onClick={() => onNavigate('/login')}
          >
            Return to Login
          </Button>
        </div>
      ) : (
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
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (error) setError(null)
            }}
            leftIcon={<Mail className="h-4 w-4" />}
            required
          />

          <Button type="submit" fullWidth size="lg" loading={submitting}>
            {submitting ? 'Sending link...' : 'Send Reset Link'}
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
