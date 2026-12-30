import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  CalendarCheck2,
  CalendarClock,
  Mail,
  Phone,
  Send,
  User,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  LoadingBlock,
} from '../components/common/index.ts'
import { Grid, PageHeader } from '../components/layout/index.ts'
import { WorkingHoursEditor } from '../components/staff/WorkingHoursEditor.tsx'
import { useToast } from '../hooks/useToast.ts'
import { ApiClientError } from '../services/api.ts'
import {
  getStaffProfile,
  sendStaffInvite,
  updateStaffWorkingHours,
} from '../services/staffApi.ts'
import type {
  DayWorkingHours,
  InvitationStatus,
  StaffProfileResponse,
} from '../types/staff.ts'

export interface StaffProfilePageProps {
  staffId: string
  onBack: () => void
}

const INVITE_BADGE: Record<
  InvitationStatus,
  { label: string; variant: 'neutral' | 'warning' | 'success' }
> = {
  not_sent: { label: 'Invite Not Sent', variant: 'neutral' },
  pending: { label: 'Invite Pending', variant: 'warning' },
  accepted: { label: 'Invite Accepted', variant: 'success' },
}

export function StaffProfilePage({ staffId, onBack }: StaffProfilePageProps) {
  const { addToast } = useToast()

  const [profile, setProfile] = useState<StaffProfileResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [inviting, setInviting] = useState(false)

  const loadProfile = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await getStaffProfile(staffId)
      setProfile(res.data)
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to load staff profile.',
      )
    } finally {
      setLoading(false)
    }
  }, [staffId])

  useEffect(() => {
    let mounted = true
    getStaffProfile(staffId)
      .then((res) => {
        if (mounted) {
          setProfile(res.data)
          setError(null)
        }
      })
      .catch((err: unknown) => {
        if (mounted) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'Failed to load staff profile.',
          )
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [staffId])

  const handleSaveHours = async (workingHours: DayWorkingHours[]) => {
    const res = await updateStaffWorkingHours(staffId, workingHours)
    setProfile((prev) => (prev ? { ...prev, staff: res.data.staff } : prev))
    addToast({
      variant: 'success',
      title: 'Working hours saved',
      description: 'Weekly availability has been updated.',
    })
  }

  const handleSendInvite = async () => {
    setInviting(true)
    try {
      const res = await sendStaffInvite(staffId)
      setProfile((prev) => (prev ? { ...prev, staff: res.data.staff } : prev))
      addToast({
        variant: 'success',
        title: 'Invitation updated',
        description: res.message,
      })
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Invitation failed',
        description:
          err instanceof ApiClientError ? err.message : 'Unable to send invite.',
      })
    } finally {
      setInviting(false)
    }
  }

  if (loading) {
    return <LoadingBlock title="Loading staff profile..." />
  }

  if (error || !profile) {
    return (
      <Card className="border-danger-border">
        <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-foreground">
                Unable to load staff profile
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                {error ?? 'Staff member not found.'}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onBack}>
              Back to Staff
            </Button>
            <Button size="sm" onClick={() => void loadProfile()}>
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const { staff, appointmentStats, upcomingAppointments, recentHistory } = profile
  const inviteMeta = INVITE_BADGE[staff.invitationStatus]

  return (
    <div className="space-y-6">
      <PageHeader
        title={staff.fullName}
        description={staff.jobTitle || 'Team Member'}
        badge={
          <div className="flex items-center gap-2">
            <Badge
              variant={staff.status === 'active' ? 'success' : 'neutral'}
              dot
            >
              {staff.status === 'active' ? 'Active' : 'Inactive'}
            </Badge>
            <Badge variant={inviteMeta.variant}>{inviteMeta.label}</Badge>
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {staff.invitationStatus !== 'accepted' && (
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Send className="h-3.5 w-3.5" />}
                loading={inviting}
                onClick={() => void handleSendInvite()}
              >
                {staff.invitationStatus === 'pending'
                  ? 'Resend Invite'
                  : 'Send Email Invite'}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={onBack}
            >
              Back to Staff
            </Button>
          </div>
        }
      />

      {/* Personal Info + Appointment Stats */}
      <Grid cols={3} gap="md">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-primary" aria-hidden="true" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center gap-2 text-text-secondary">
              <Mail className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
              <span className="truncate">{staff.email}</span>
            </div>
            <div className="flex items-center gap-2 text-text-secondary">
              <Phone className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
              <span>{staff.phone || 'No phone number'}</span>
            </div>
            {staff.description && (
              <p className="border-t border-border pt-3 text-xs leading-relaxed text-text-secondary">
                {staff.description}
              </p>
            )}
            <p className="text-xs text-text-muted">
              Joined {new Date(staff.createdAt).toLocaleDateString()}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Briefcase className="h-4 w-4 text-primary" aria-hidden="true" />
              Assigned Services
            </CardTitle>
            <CardDescription>
              Services this staff member can fulfill.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {staff.assignedServices.length === 0 ? (
              <p className="text-sm text-text-secondary">
                No services assigned yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {staff.assignedServices.map((svc) => (
                  <Badge key={svc.id} variant="primary" size="md">
                    {svc.name}
                    {svc.duration ? ` (${svc.duration}m)` : ''}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <CalendarCheck2 className="h-4 w-4 text-primary" aria-hidden="true" />
              Appointment Statistics
            </CardTitle>
            <CardDescription>Live figures from database records.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-center">
            {[
              { label: 'Total', value: appointmentStats.total },
              { label: 'Upcoming', value: appointmentStats.upcoming },
              { label: 'Completed', value: appointmentStats.completed },
              { label: 'Cancelled', value: appointmentStats.cancelled },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-border bg-background/60 p-2.5"
              >
                <p className="text-lg font-bold text-foreground tabular-nums">
                  {stat.value}
                </p>
                <p className="text-[11px] text-text-secondary">{stat.label}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </Grid>

      {/* Weekly Working Hours Editor */}
      <WorkingHoursEditor
        key={staff.updatedAt}
        initialHours={staff.workingHours}
        onSave={handleSaveHours}
      />

      {/* Upcoming & Recent Appointment History */}
      <Grid cols={2} gap="md">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Upcoming Appointments</CardTitle>
            <CardDescription>Scheduled bookings assigned to {staff.fullName}.</CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingAppointments.length === 0 ? (
              <EmptyState
                icon={<CalendarClock className="h-5 w-5" />}
                title="No upcoming appointments"
                description="Upcoming bookings will appear here once the Appointments module is active."
                className="py-8"
              />
            ) : (
              <ul className="divide-y divide-border text-sm">
                {upcomingAppointments.map((appt) => (
                  <li key={appt.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium text-foreground">{appt.serviceName}</p>
                      <p className="text-xs text-text-secondary">
                        {appt.customerName} · {appt.date} {appt.time}
                      </p>
                    </div>
                    <Badge variant="primary" size="sm">
                      {appt.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Recent Appointment History</CardTitle>
            <CardDescription>Completed and cancelled appointments.</CardDescription>
          </CardHeader>
          <CardContent>
            {recentHistory.length === 0 ? (
              <EmptyState
                icon={<CalendarCheck2 className="h-5 w-5" />}
                title="No appointment history yet"
                description="Completed or cancelled bookings for this team member will be listed here."
                className="py-8"
              />
            ) : (
              <ul className="divide-y divide-border text-sm">
                {recentHistory.map((appt) => (
                  <li key={appt.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium text-foreground">{appt.serviceName}</p>
                      <p className="text-xs text-text-secondary">
                        {appt.customerName} · {appt.date} {appt.time}
                      </p>
                    </div>
                    <Badge variant="neutral" size="sm">
                      {appt.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </Grid>
    </div>
  )
}
