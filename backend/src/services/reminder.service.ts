import { Appointment } from '../models/Appointment.js'
import { diffDays, getNowInTimezone, timeToMinutes } from '../utils/timezone.js'
import { dispatchNotification } from './notification.service.js'

/**
 * Processes upcoming pending/confirmed appointments and dispatches:
 * - 24-hour reminder (1380–1440 mins before start)
 * - 1-hour reminder (45–60 mins before start)
 * Uses dedupeKey on Notification to guarantee zero duplicate reminders.
 */
export async function processAppointmentReminders(): Promise<{
  sentCount: number
}> {
  const appointments = await Appointment.find({
    status: { $in: ['pending', 'confirmed'] },
  }).lean()

  let sentCount = 0

  for (const appt of appointments) {
    const now = getNowInTimezone(appt.timezone)
    const daysAhead = diffDays(now.dateStr, appt.appointmentDate)
    if (daysAhead < 0 || daysAhead > 2) continue

    const minutesUntil =
      daysAhead * 24 * 60 + (timeToMinutes(appt.startTime) - now.minutesOfDay)

    let windowTag: 'rem24' | 'rem1' | null = null
    let label = ''

    if (minutesUntil >= 1380 && minutesUntil <= 1440) {
      windowTag = 'rem24'
      label = 'in 24 hours'
    } else if (minutesUntil >= 45 && minutesUntil <= 60) {
      windowTag = 'rem1'
      label = 'in 1 hour'
    }

    if (!windowTag) continue

    const dedupeKey = `${windowTag}:${String(appt._id)}:${appt.appointmentDate}:${appt.startTime}`
    const created = await dispatchNotification({
      recipientId: String(appt.customerId),
      workspaceId: String(appt.workspaceId),
      type: 'appointment_reminder',
      title: `Appointment Reminder (${label})`,
      message: `Reminder: ${appt.serviceSnapshot.name} with ${appt.businessSnapshot.businessName} on ${appt.appointmentDate} at ${appt.startTime}.`,
      relatedEntityId: String(appt._id),
      relatedEntityType: 'appointment',
      dedupeKey,
    })

    if (created) sentCount += 1
  }

  return { sentCount }
}

let reminderTimer: ReturnType<typeof setInterval> | null = null

export function startReminderScheduler(): void {
  if (reminderTimer) return
  reminderTimer = setInterval(() => {
    void processAppointmentReminders().catch((err: unknown) => {
      console.error('[reminder-scheduler] Error:', err)
    })
  }, 60_000)
  reminderTimer.unref()
}

export function stopReminderScheduler(): void {
  if (reminderTimer) {
    clearInterval(reminderTimer)
    reminderTimer = null
  }
}
