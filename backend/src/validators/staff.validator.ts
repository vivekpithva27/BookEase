import { z } from 'zod'
import { DAYS_OF_WEEK, STAFF_STATUSES } from '../types/staff.js'

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

const optionalImageSchema = z
  .string()
  .trim()
  .max(2048, 'Profile image URL must be at most 2048 characters.')
  .refine(
    (val) => val === '' || /^https?:\/\/.+/i.test(val),
    'Profile image must be a valid http:// or https:// URL.',
  )
  .optional()
  .default('')

const optionalPhoneSchema = z
  .string()
  .trim()
  .max(25, 'Phone number is too long.')
  .refine(
    (val) => val === '' || /^[+\d][\d\s()-]{6,20}$/.test(val),
    'Please enter a valid phone number.',
  )
  .optional()
  .default('')

const timeIntervalSchema = z
  .object({
    startTime: z.string().regex(TIME_REGEX, 'Start time must be in HH:MM format.'),
    endTime: z.string().regex(TIME_REGEX, 'End time must be in HH:MM format.'),
  })
  .refine((item) => toMinutes(item.endTime) > toMinutes(item.startTime), {
    message: 'End time must be later than start time.',
    path: ['endTime'],
  })

const dayWorkingHoursSchema = z
  .object({
    day: z.enum(DAYS_OF_WEEK),
    isAvailable: z.boolean(),
    intervals: z.array(timeIntervalSchema).max(6, 'At most 6 intervals per day.'),
    breaks: z.array(timeIntervalSchema).max(6, 'At most 6 breaks per day.'),
  })
  .superRefine((dayConfig, ctx) => {
    if (!dayConfig.isAvailable) return

    if (dayConfig.intervals.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['intervals'],
        message: `${dayConfig.day} is marked available and needs at least one working interval.`,
      })
      return
    }

    const sortedIntervals = [...dayConfig.intervals].sort(
      (a, b) => toMinutes(a.startTime) - toMinutes(b.startTime),
    )

    for (let i = 1; i < sortedIntervals.length; i++) {
      if (
        toMinutes(sortedIntervals[i].startTime) <
        toMinutes(sortedIntervals[i - 1].endTime)
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['intervals'],
          message: `Working intervals on ${dayConfig.day} must not overlap.`,
        })
        return
      }
    }

    const sortedBreaks = [...dayConfig.breaks].sort(
      (a, b) => toMinutes(a.startTime) - toMinutes(b.startTime),
    )

    for (let i = 1; i < sortedBreaks.length; i++) {
      if (
        toMinutes(sortedBreaks[i].startTime) <
        toMinutes(sortedBreaks[i - 1].endTime)
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['breaks'],
          message: `Break intervals on ${dayConfig.day} must not overlap.`,
        })
        return
      }
    }

    for (const brk of sortedBreaks) {
      const brkStart = toMinutes(brk.startTime)
      const brkEnd = toMinutes(brk.endTime)
      const fitsInWork = sortedIntervals.some(
        (work) =>
          toMinutes(work.startTime) <= brkStart &&
          brkEnd <= toMinutes(work.endTime),
      )
      if (!fitsInWork) {
        ctx.addIssue({
          code: 'custom',
          path: ['breaks'],
          message: `Break ${brk.startTime}–${brk.endTime} on ${dayConfig.day} must fall within working hours.`,
        })
        return
      }
    }
  })

const staffBaseSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(100, 'Full name must be at most 100 characters.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.'),
  phone: optionalPhoneSchema,
  profileImage: optionalImageSchema,
  jobTitle: z
    .string()
    .trim()
    .max(80, 'Job title must be at most 80 characters.')
    .optional()
    .default(''),
  description: z
    .string()
    .trim()
    .max(1000, 'Description must be at most 1000 characters.')
    .optional()
    .default(''),
  assignedServices: z.array(z.string().trim()).optional().default([]),
  status: z.enum(STAFF_STATUSES).optional().default('active'),
})

export const createStaffSchema = staffBaseSchema.extend({
  sendInvite: z.boolean().optional().default(false),
})

export const updateStaffSchema = staffBaseSchema

export const updateStaffStatusSchema = z.object({
  status: z.enum(STAFF_STATUSES, {
    error: 'Status must be either active or inactive.',
  }),
})

export const updateWorkingHoursSchema = z.object({
  workingHours: z
    .array(dayWorkingHoursSchema)
    .length(7, 'Working hours must include all 7 days of the week.')
    .refine(
      (items) => new Set(items.map((i) => i.day)).size === 7,
      'Each day of the week must appear exactly once.',
    ),
})

export const acceptInvitationSchema = z.object({
  token: z.string().trim().min(16, 'Invitation token is invalid.'),
})

export type CreateStaffInput = z.infer<typeof createStaffSchema>
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>
export type UpdateStaffStatusInput = z.infer<typeof updateStaffStatusSchema>
export type UpdateWorkingHoursInput = z.infer<typeof updateWorkingHoursSchema>
