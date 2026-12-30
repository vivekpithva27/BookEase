import { AlertCircle, CheckCircle2, MailCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AuthLayout } from '../components/auth/AuthLayout.tsx'
import { Button, Spinner } from '../components/common/index.ts'
import { ApiClientError } from '../services/api.ts'
import {
  acceptStaffInvitation,
  verifyStaffInvitation,
} from '../services/staffApi.ts'

export interface StaffInviteAcceptPageProps {
  onNavigate: (path: string) => void
}

type InviteState =
  | { kind: 'checking' }
  | { kind: 'valid'; staffName: string }
  | { kind: 'invalid' }
  | { kind: 'accepted' }

export function StaffInviteAcceptPage({
  onNavigate,
}: StaffInviteAcceptPageProps) {
  const token = new URLSearchParams(window.location.search).get('token') ?? ''
  const [state, setState] = useState<InviteState>(
    token.length >= 16 ? { kind: 'checking' } : { kind: 'invalid' },
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (token.length < 16) return
    let mounted = true
    verifyStaffInvitation(token)
      .then((res) => {
        if (!mounted) return
        if (res.data.valid) {
          setState({ kind: 'valid', staffName: res.data.staffName ?? 'Team Member' })
        } else {
          setState({ kind: 'invalid' })
        }
      })
      .catch(() => {
        if (mounted) setState({ kind: 'invalid' })
      })
    return () => {
      mounted = false
    }
  }, [token])

  const handleAccept = async () => {
    setSubmitting(true)
    setError(null)
    try {
      await acceptStaffInvitation(token)
      setState({ kind: 'accepted' })
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to accept invitation.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Team Invitation"
      description="Confirm your invitation to join a business team on BookEase."
      onBackHome={() => onNavigate('/')}
    >
      {state.kind === 'checking' && (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <Spinner size="lg" label="Checking invitation" />
          <p className="text-sm text-text-secondary">
            Verifying your invitation link...
          </p>
        </div>
      )}

      {state.kind === 'invalid' && (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-soft px-3.5 py-3 text-sm text-danger-text"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              This staff invitation link is invalid or has expired. Please ask
              your Business Owner to resend the invitation.
            </span>
          </div>
          <Button fullWidth onClick={() => onNavigate('/')}>
            Return to Home
          </Button>
        </div>
      )}

      {state.kind === 'valid' && (
        <div className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-soft px-3.5 py-3 text-sm text-danger-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
          <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-4">
            <MailCheck className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-sm text-foreground">
              Hi <strong>{state.staffName}</strong>, click below to accept your
              team invitation.
            </p>
          </div>
          <Button
            fullWidth
            size="lg"
            loading={submitting}
            onClick={() => void handleAccept()}
          >
            Accept Team Invitation
          </Button>
        </div>
      )}

      {state.kind === 'accepted' && (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-success-border bg-success-soft px-3.5 py-3 text-sm text-success-text"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Invitation accepted! Your team profile is now marked as confirmed.
            </span>
          </div>
          <Button fullWidth onClick={() => onNavigate('/')}>
            Go to BookEase Home
          </Button>
        </div>
      )}
    </AuthLayout>
  )
}
