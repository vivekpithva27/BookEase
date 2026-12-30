import { AlertCircle, Save, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LoadingBlock,
} from '../components/common/index.ts'
import { PageHeader } from '../components/layout/index.ts'
import { useToast } from '../hooks/useToast.ts'
import { ApiClientError } from '../services/api.ts'
import {
  getNotificationPreferences,
  updateNotificationPreferences,
} from '../services/notificationApi.ts'
import type { NotificationPreferences } from '../types/notification.ts'

type PrefKey = Exclude<keyof NotificationPreferences, 'userId' | 'updatedAt'>

const PREF_OPTIONS: Array<{
  key: PrefKey
  label: string
  description: string
}> = [
  {
    key: 'inAppNotifications',
    label: 'In-App Notifications',
    description: 'Show real-time alerts in the BookEase notification bell and center.',
  },
  {
    key: 'emailNotifications',
    label: 'Email Notifications',
    description: 'Receive booking confirmations, updates, and receipts via email.',
  },
  {
    key: 'appointmentReminders',
    label: 'Appointment Reminders',
    description: 'Receive automatic 24-hour and 1-hour reminders before appointments.',
  },
  {
    key: 'paymentNotifications',
    label: 'Payment & Invoice Notifications',
    description: 'Get notified when payments are recorded, fail, or invoices are issued.',
  },
  {
    key: 'marketingNotifications',
    label: 'Marketing & Product Updates',
    description: 'Optional announcements about new BookEase features and tips.',
  },
]

export function NotificationPreferencesPage() {
  const { addToast } = useToast()

  const [prefs, setPrefs] = useState<Omit<
    NotificationPreferences,
    'userId' | 'updatedAt'
  > | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    getNotificationPreferences()
      .then((res) => {
        if (!mounted) return
        const p = res.data.preferences
        setPrefs({
          emailNotifications: p.emailNotifications,
          inAppNotifications: p.inAppNotifications,
          appointmentReminders: p.appointmentReminders,
          paymentNotifications: p.paymentNotifications,
          marketingNotifications: p.marketingNotifications,
        })
        setError(null)
      })
      .catch((err: unknown) => {
        if (mounted) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'Failed to load notification preferences.',
          )
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const handleSave = async () => {
    if (!prefs) return
    setSaving(true)
    try {
      await updateNotificationPreferences(prefs)
      addToast({
        variant: 'success',
        title: 'Notification preferences saved',
      })
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Save failed',
        description:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to save preferences.',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notification Settings"
        description="Control how and when BookEase sends you alerts and reminders."
        actions={
          prefs ? (
            <Button
              leftIcon={<Save className="h-4 w-4" />}
              loading={saving}
              onClick={() => void handleSave()}
            >
              Save Preferences
            </Button>
          ) : undefined
        }
      />

      {loading ? (
        <LoadingBlock title="Loading preferences..." />
      ) : error || !prefs ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-danger-border bg-danger-soft p-4 text-sm text-danger-text"
        >
          <AlertCircle className="h-4 w-4" />
          <span>{error ?? 'Unable to load preferences.'}</span>
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Notification Channels &amp; Categories</CardTitle>
            <CardDescription>
              Changes apply immediately to future bookings, reminders, and payments.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {PREF_OPTIONS.map((opt) => (
              <label
                key={opt.key}
                className="flex cursor-pointer items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {opt.label}
                  </p>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    {opt.description}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[opt.key]}
                  onChange={(e) =>
                    setPrefs((prev) =>
                      prev ? { ...prev, [opt.key]: e.target.checked } : prev,
                    )
                  }
                  className="h-4.5 w-4.5 shrink-0 rounded border-border accent-primary"
                />
              </label>
            ))}

            <div className="flex items-start gap-2.5 pt-4 text-xs text-text-secondary">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                <strong>Essential Security Notifications:</strong> Password resets
                and critical account security alerts are always enabled and cannot be
                disabled.
              </span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
