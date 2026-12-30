import type { DayOfWeek, TimeInterval } from './staff.js'

export interface BusinessDayHours {
    day: DayOfWeek
    isClosed: boolean
    openTime: string
    closeTime: string
    breaks: TimeInterval[]
}

export interface SpecialWorkingHours {
    date: string
    isClosed: boolean
    openTime: string
    closeTime: string
    breaks: TimeInterval[]
    note: string
}

export interface SafeBusinessHours {
    id: string
    workspaceId: string
    businessOwnerId: string
    timezone: string
    weeklyHours: BusinessDayHours[]
    specialHours: SpecialWorkingHours[]
    updatedAt: string
}

export interface SafeHoliday {
    id: string
    workspaceId: string
    businessOwnerId: string
    title: string
    date: string
    isFullDay: boolean
    startTime: string
    endTime: string
    description: string
    createdAt: string
}

