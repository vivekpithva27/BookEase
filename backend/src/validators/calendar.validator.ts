import { z } from 'zod'
import { DAYS_OF_WEEK } from '../types/staff.js'

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

const breakSchema = z
  .object({
    startTime: z.string().regex(TIME_REGEX, 'Break start must be HH:MM.'),
    endTime: z.string().regex(TIME_REGEX, 'Break end must be HH:MM.'),
  })
  .refine((b) => toMinutes(b.endTime) > toMinutes(b.startTime), {
    message: 'Break end time must be later than break start time.',
    path: ['endTime'],
  })

const businessDaySchema = z
  .object({
    day: z.enum(DAYS_OF_WEEK),
    isClosed: z.boolean(),
    openTime: z.string().regex(TIME_REGEX, 'Open time must be HH:MM.'),
    closeTime: z.string().regex(TIME_REGEX, 'Close time must be HH:MM.'),
    breaks: z.array(breakSchema).max(6).optional().default([]),
  })
  .superRefine((d, ctx) => {
    if (d.isClosed) return
    const open = toMinutes(d.openTime)
    const close = toMinutes(d.closeTime)
    if (close <= open) {
      ctx.addIssue({
        code: 'custom',
        path: ['closeTime'],
        message: `${d.day} closing time must be later than opening time.`,
      })
      return
    }
    for (const brk of d.breaks) {
      if (toMinutes(brk.startTime) < open || toMinutes(brk.endTime) > close) {
        ctx.addIssue({
          code: 'custom',
          path: ['breaks'],
          message: `Break on ${d.day} must fall within business opening hours.`,
        })
        return
      }
    }
  })

const specialHoursSchema = z
  .object({
    date: z.string().regex(DATE_REGEX, 'Special date must be YYYY-MM-DD.'),
    isClosed: z.boolean(),
    openTime: z.string().regex(TIME_REGEX, 'Open time must be HH:MM.').optional().default('09:00'),
    closeTime: z.string().regex(TIME_REGEX, 'Close time must be HH:MM.').optional().default('18:00'),
    breaks: z.array(breakSchema).max(6).optional().default([]),
    note: z.string().trim().max(200).optional().default(''),
  })
  .superRefine((s, ctx) => {
    if (s.isClosed) return
    const open = toMinutes(s.openTime)
    const close = toMinutes(s.closeTime)
    if (close <= open) {
      ctx.addIssue({
        code: 'custom',
        path: ['closeTime'],
        message: `Special hours closing time on ${s.date} must be later than opening time.`,
      })
    }
  })

export const updateBusinessHoursSchema = z.object({
  timezone: z.string().trim().min(2).max(80).optional(),
  weeklyHours: z
    .array(businessDaySchema)
    .length(7, 'Weekly hours must include all 7 days.')
    .refine(
      (items) => new Set(items.map((i) => i.day)).size === 7,
      'Each day of the week must appear exactly once.',
    ),
  specialHours: z.array(specialHoursSchema).max(60).optional().default([]),
})

export const createHolidaySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Holiday title must be at least 2 characters.')
      .max(120, 'Holiday title must be at most 120 characters.'),
    date: z.string().regex(DATE_REGEX, 'Holiday date must be YYYY-MM-DD.'),
    isFullDay: z.boolean().optional().default(true),
    startTime: z.string().regex(TIME_REGEX).optional().default('00:00'),
    endTime: z.string().regex(TIME_REGEX).optional().default('23:59'),
    description: z.string().trim().max(300).optional().default(''),
  })
  .superRefine((h, ctx) => {
    if (!h.isFullDay && toMinutes(h.endTime) <= toMinutes(h.startTime)) {
      ctx.addIssue({
        code: 'custom',
        path: ['endTime'],
        message: 'Holiday end time must be later than start time.',
      })
    }
  })

export const calendarRescheduleSchema = z.object({
  appointmentDate: z
    .string()
    .regex(DATE_REGEX, 'Appointment date must be YYYY-MM-DD.'),
  startTime: z.string().regex(TIME_REGEX, 'Start time must be HH:MM.'),
  staffId: z.string().trim().optional(),
})

export type UpdateBusinessHoursInput = z.infer<typeof updateBusinessHoursSchema>
export type CreateHolidayInput = z.infer<typeof createHolidaySchema>
export type CalendarRescheduleInput = z.infer<typeof calendarRescheduleSchema>
