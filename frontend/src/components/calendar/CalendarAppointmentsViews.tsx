import { useState, type DragEvent } from 'react'
import type { BookingRecord } from '../../types/booking.ts'
import type { CalendarViewMode } from '../../types/calendar.ts'
import { APPOINTMENT_STATUS_META } from '../../types/dashboard.ts'
import type { StaffMember } from '../../types/staff.ts'
import { cn } from '../../utils/cn.ts'
import { Badge } from '../common/index.ts'

export interface CalendarAppointmentsViewsProps {
  viewMode: CalendarViewMode
  anchorDate: string
  todayStr: string
  appointments: BookingRecord[]
  staffList: StaffMember[]
  onSelectAppointment: (appt: BookingRecord) => void
  onSelectDateFromMonth: (dateStr: string) => void
  onDropReschedule: (
    appointmentId: string,
    targetDate: string,
    targetTime: string,
    targetStaffId?: string,
  ) => Promise<void>
}

const HOURS = Array.from({ length: 14 }, (_, i) => i + 7) // 07:00 .. 20:00

const STATUS_CARD_STYLE: Record<string, string> = {
  pending: 'border-warning-border bg-warning-soft/80 text-foreground',
  confirmed: 'border-primary/40 bg-primary-soft/80 text-foreground',
  completed: 'border-success-border bg-success-soft/80 text-foreground',
  cancelled: 'border-danger-border bg-danger-soft/70 text-text-secondary line-through',
  rejected: 'border-danger-border bg-danger-soft/70 text-text-secondary line-through',
}

function isDraggableStatus(status: string): boolean {
  return status === 'pending' || status === 'confirmed'
}

function getWeekDates(anchorDate: string): string[] {
  const [y, m, d] = anchorDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  const day = dt.getUTCDay()
  const diffToMon = day === 0 ? -6 : 1 - day
  dt.setUTCDate(dt.getUTCDate() + diffToMon)
  return Array.from({ length: 7 }, (_, idx) => {
    const cell = new Date(dt)
    cell.setUTCDate(dt.getUTCDate() + idx)
    return cell.toISOString().slice(0, 10)
  })
}

function getMonthGrid(anchorDate: string): Array<string | null> {
  const [y, m] = anchorDate.split('-').map(Number)
  const first = new Date(Date.UTC(y, m - 1, 1))
  const startDay = first.getUTCDay()
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const cells: Array<string | null> = []
  for (let i = 0; i < startDay; i++) cells.push(null)
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(`${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`)
  }
  return cells
}

export function CalendarAppointmentsViews({
  viewMode,
  anchorDate,
  todayStr,
  appointments,
  staffList,
  onSelectAppointment,
  onSelectDateFromMonth,
  onDropReschedule,
}: CalendarAppointmentsViewsProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null)
  const [nowHour] = useState(() => new Date().getHours())

  const handleDragStart = (e: DragEvent, appt: BookingRecord) => {
    if (!isDraggableStatus(appt.status)) {
      e.preventDefault()
      return
    }
    setDraggedId(appt.id)
    e.dataTransfer.setData('text/plain', appt.id)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDrop = async (
    e: DragEvent,
    targetDate: string,
    targetTime: string,
    targetStaffId?: string,
  ) => {
    e.preventDefault()
    const id = e.dataTransfer.getData('text/plain') || draggedId
    setDraggedId(null)
    setDropTargetKey(null)
    if (!id) return
    await onDropReschedule(id, targetDate, targetTime, targetStaffId)
  }

  const renderAppointmentCard = (appt: BookingRecord, compact = false) => {
    const meta = APPOINTMENT_STATUS_META[appt.status]
    const draggable = isDraggableStatus(appt.status)
    return (
      <div
        key={appt.id}
        draggable={draggable}
        onDragStart={(e) => handleDragStart(e, appt)}
        onDragEnd={() => {
          setDraggedId(null)
          setDropTargetKey(null)
        }}
        onClick={() => onSelectAppointment(appt)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onSelectAppointment(appt)
          }
        }}
        className={cn(
          'cursor-pointer rounded-lg border p-2 text-left transition-all hover:shadow-xs',
          STATUS_CARD_STYLE[appt.status] ?? 'border-border bg-surface',
          draggable && 'cursor-grab active:cursor-grabbing',
          draggedId === appt.id && 'opacity-50',
        )}
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="truncate text-[11px] font-semibold tabular-nums">
            {appt.startTime}–{appt.endTime}
          </span>
          {!compact && (
            <Badge variant={meta.variant} size="sm">
              {meta.label}
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-xs font-semibold">
          {appt.customerDetails.fullName}
        </p>
        <p className="truncate text-[11px] text-text-secondary">
          {appt.serviceSnapshot.name} · {appt.staffSnapshot.fullName}
        </p>
      </div>
    )
  }

  if (viewMode === 'day') {
    const dayAppts = appointments.filter((a) => a.appointmentDate === anchorDate)
    const isToday = anchorDate === todayStr
    const columns =
      staffList.length > 0
        ? staffList.map((s) => ({ id: s.id, name: s.fullName }))
        : [{ id: 'all', name: 'All Staff' }]

    return (
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <div className="min-w-[640px]">
          <div
            className="grid border-b border-border bg-surface-subtle/60"
            style={{
              gridTemplateColumns: `80px repeat(${columns.length}, minmax(160px, 1fr))`,
            }}
          >
            <div className="px-3 py-2.5 text-xs font-semibold text-text-secondary">
              Time
            </div>
            {columns.map((col) => (
              <div
                key={col.id}
                className="border-l border-border px-3 py-2.5 text-xs font-semibold text-foreground"
              >
                {col.name}
              </div>
            ))}
          </div>

          {HOURS.map((hour) => {
            const hourStr = `${String(hour).padStart(2, '0')}:00`
            return (
              <div
                key={hour}
                className={cn(
                  'relative grid border-b border-border/70 last:border-b-0',
                  isToday && hour === nowHour && 'bg-primary-soft/20',
                )}
                style={{
                  gridTemplateColumns: `80px repeat(${columns.length}, minmax(160px, 1fr))`,
                }}
              >
                {isToday && hour === nowHour && (
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary"
                    aria-hidden="true"
                  />
                )}
                <div className="px-3 py-3 text-xs font-medium text-text-muted tabular-nums">
                  {hourStr}
                </div>
                {columns.map((col) => {
                  const cellKey = `day-${hour}-${col.id}`
                  const cellAppts = dayAppts.filter((a) => {
                    const apptHour = Number(a.startTime.split(':')[0])
                    const matchesStaff =
                      col.id === 'all' || a.staffId === col.id
                    return apptHour === hour && matchesStaff
                  })
                  return (
                    <div
                      key={cellKey}
                      onDragOver={(e) => {
                        e.preventDefault()
                        setDropTargetKey(cellKey)
                      }}
                      onDragLeave={() => setDropTargetKey(null)}
                      onDrop={(e) =>
                        void handleDrop(
                          e,
                          anchorDate,
                          hourStr,
                          col.id === 'all' ? undefined : col.id,
                        )
                      }
                      className={cn(
                        'min-h-14 space-y-1.5 border-l border-border p-1.5 transition-colors',
                        dropTargetKey === cellKey && 'bg-primary-soft/50',
                      )}
                    >
                      {cellAppts.map((appt) => renderAppointmentCard(appt))}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  if (viewMode === 'week') {
    const weekDates = getWeekDates(anchorDate)
    return (
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <div className="min-w-[820px]">
          <div className="grid grid-cols-8 border-b border-border bg-surface-subtle/60">
            <div className="px-3 py-2.5 text-xs font-semibold text-text-secondary">
              Time
            </div>
            {weekDates.map((d) => {
              const isToday = d === todayStr
              return (
                <div
                  key={d}
                  className={cn(
                    'border-l border-border px-2.5 py-2.5 text-center text-xs font-semibold',
                    isToday ? 'bg-primary-soft text-primary' : 'text-foreground',
                  )}
                >
                  {new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', {
                    weekday: 'short',
                    day: 'numeric',
                    timeZone: 'UTC',
                  })}
                </div>
              )
            })}
          </div>

          {HOURS.map((hour) => {
            const hourStr = `${String(hour).padStart(2, '0')}:00`
            return (
              <div
                key={hour}
                className="grid grid-cols-8 border-b border-border/70 last:border-b-0"
              >
                <div className="px-3 py-3 text-xs font-medium text-text-muted tabular-nums">
                  {hourStr}
                </div>
                {weekDates.map((d) => {
                  const cellKey = `week-${d}-${hour}`
                  const cellAppts = appointments.filter(
                    (a) =>
                      a.appointmentDate === d &&
                      Number(a.startTime.split(':')[0]) === hour,
                  )
                  return (
                    <div
                      key={cellKey}
                      onDragOver={(e) => {
                        e.preventDefault()
                        setDropTargetKey(cellKey)
                      }}
                      onDragLeave={() => setDropTargetKey(null)}
                      onDrop={(e) => void handleDrop(e, d, hourStr)}
                      className={cn(
                        'min-h-14 space-y-1 border-l border-border p-1 transition-colors',
                        dropTargetKey === cellKey && 'bg-primary-soft/50',
                      )}
                    >
                      {cellAppts.map((appt) => renderAppointmentCard(appt, true))}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // Month View
  const monthCells = getMonthGrid(anchorDate)
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="grid grid-cols-7 border-b border-border bg-surface-subtle/60 text-center text-xs font-semibold text-text-secondary">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="py-2.5">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 divide-x divide-y divide-border">
        {monthCells.map((dateStr, idx) => {
          if (!dateStr) {
            return <div key={`empty-${idx}`} className="min-h-24 bg-background/40" />
          }
          const dayAppts = appointments.filter((a) => a.appointmentDate === dateStr)
          const isToday = dateStr === todayStr
          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onSelectDateFromMonth(dateStr)}
              className={cn(
                'flex min-h-24 cursor-pointer flex-col items-start p-2 text-left transition-colors hover:bg-surface-subtle/60',
                isToday && 'bg-primary-soft/25',
              )}
            >
              <div className="flex w-full items-center justify-between">
                <span
                  className={cn(
                    'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
                    isToday
                      ? 'bg-primary text-white'
                      : 'text-foreground',
                  )}
                >
                  {Number(dateStr.slice(8))}
                </span>
                {dayAppts.length > 0 && (
                  <Badge variant="primary" size="sm">
                    {dayAppts.length}
                  </Badge>
                )}
              </div>
              <div className="mt-1.5 w-full space-y-1">
                {dayAppts.slice(0, 2).map((appt) => (
                  <div
                    key={appt.id}
                    className="truncate rounded bg-primary-soft px-1.5 py-0.5 text-[10px] font-medium text-primary"
                  >
                    {appt.startTime} {appt.customerDetails.fullName}
                  </div>
                ))}
                {dayAppts.length > 2 && (
                  <p className="text-[10px] text-text-muted">
                    +{dayAppts.length - 2} more
                  </p>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
