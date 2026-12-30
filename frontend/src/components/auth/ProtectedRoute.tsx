import { ShieldAlert } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { useAuth } from '../../hooks/useAuth.ts'
import type { UserRole } from '../../types/api.ts'
import { ROLE_DASHBOARD_ROUTES, ROLE_LABELS } from '../../types/auth.ts'
import { Button, Card, CardContent, LoadingBlock } from '../common/index.ts'

export interface ProtectedRouteProps {
  allowedRoles?: UserRole[]
  onNavigate: (path: string) => void
  children: ReactNode
}

export function ProtectedRoute({
  allowedRoles,
  onNavigate,
  children,
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      onNavigate('/login')
    }
  }, [isLoading, isAuthenticated, onNavigate])

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <LoadingBlock
          title="Verifying session..."
          description="Checking your authentication status securely."
          className="w-full max-w-md"
        />
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return null
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <Card className="w-full max-w-md">
          <CardContent className="p-7 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-danger-border bg-danger-soft text-danger">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-foreground">
              Access Restricted
            </h1>
            <p className="mt-2 text-sm text-text-secondary">
              Your account ({ROLE_LABELS[user.role]}) does not have permission to
              view this dashboard.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Button onClick={() => onNavigate(ROLE_DASHBOARD_ROUTES[user.role])}>
                Go to My Dashboard
              </Button>
              <Button variant="outline" onClick={() => onNavigate('/')}>
                Back to Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}
