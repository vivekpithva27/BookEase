import { AlertCircle, Coffee, Plus, Save, Trash2 } from 'lucide-react'
import { useState } from 'react'
import {
  DAY_LABELS,
  type DayWorkingHours,
  type TimeInterval,
} from '../../types/staff.ts'
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '../common/index.ts'

export interface WorkingHoursEditorProps {
  initialHours: DayWorkingHours[]
  onSave: (workingHours: DayWorkingHours[]) => Promise<void>
}

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

function validateSchedule(days: DayWorkingHours[]): string | null {
  for (const day of days) {
    const label = DAY_LABELS[day.day]
    if (!day.isAvailable) continue

    if (day.intervals.length === 0) {
      return `${label} is marked available and needs at least one working interval.`
    }

    for (const iv of day.intervals) {
      if (!iv.startTime || !iv.endTime || toMinutes(iv.endTime) <= toMinutes(iv.startTime)) {
        return `On ${label}, each working interval end time must be later than start time.`
      }
    }

    const sortedWork = [...day.intervals].sort(
      (a, b) => toMinutes(a.startTime) - toMinutes(b.startTime),
    )
    for (let i = 1; i < sortedWork.length; i++) {
      if (toMinutes(sortedWork[i].startTime) < toMinutes(sortedWork[i - 1].endTime)) {
        return `Working intervals on ${label} must not overlap.`
      }
    }

    const sortedBreaks = [...day.breaks].sort(
      (a, b) => toMinutes(a.startTime) - toMinutes(b.startTime),
    )
    for (const brk of sortedBreaks) {
      if (!brk.startTime || !brk.endTime || toMinutes(brk.endTime) <= toMinutes(brk.startTime)) {
        return `On ${label}, break end time must be later than break start time.`
      }
      const fits = sortedWork.some(
        (w) =>
          toMinutes(w.startTime) <= toMinutes(brk.startTime) &&
          toMinutes(brk.endTime) <= toMinutes(w.endTime),
      )
      if (!fits) {
        return `Break ${brk.startTime}–${brk.endTime} on ${label} must fall within working hours.`
      }
    }
    for (let i = 1; i < sortedBreaks.length; i++) {
      if (toMinutes(sortedBreaks[i].startTime) < toMinutes(sortedBreaks[i - 1].endTime)) {
        return `Break intervals on ${label} must not overlap.`
      }
    }
  }
  return null
}

export function WorkingHoursEditor({
  initialHours,
  onSave,
}: WorkingHoursEditorProps) {
  const [hours, setHours] = useState<DayWorkingHours[]>(() =>
    initialHours.map((d) => ({
      ...d,
      intervals: d.intervals.map((i) => ({ ...i })),
      breaks: d.breaks.map((b) => ({ ...b })),
    })),
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const updateDay = (
    dayIndex: number,
    updater: (day: DayWorkingHours) => DayWorkingHours,
  ) => {
    setError(null)
    setHours((prev) => prev.map((d, idx) => (idx === dayIndex ? updater(d) : d)))
  }

  const updateInterval = (
    dayIndex: number,
    kind: 'intervals' | 'breaks',
    itemIndex: number,
    field: keyof TimeInterval,
    value: string,
  ) => {
    updateDay(dayIndex, (day) => ({
      ...day,
      [kind]: day[kind].map((item, idx) =>
        idx === itemIndex ? { ...item, [field]: value } : item,
      ),
    }))
  }

  const handleSave = async () => {
    const validationError = validateSchedule(hours)
    if (validationError) {
      setError(validationError)
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onSave(hours)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save working hours.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Weekly Working Hours</CardTitle>
          <CardDescription>
            Configure availability, working shifts, and break intervals for each day.
          </CardDescription>
        </div>
        <Button
          size="sm"
          leftIcon={<Save className="h-4 w-4" />}
          loading={saving}
          onClick={() => void handleSave()}
        >
          Save Schedule
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-soft px-3.5 py-3 text-sm text-danger-text"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="divide-y divide-border rounded-xl border border-border">
          {hours.map((day, dayIndex) => (
            <div key={day.day} className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
                  <input
                    type="checkbox"
                    checked={day.isAvailable}
                    onChange={(e) => {
                      const checked = e.target.checked
                      updateDay(dayIndex, (d) => ({
                        ...d,
                        isAvailable: checked,
                        intervals:
                          checked && d.intervals.length === 0
                            ? [{ startTime: '09:00', endTime: '17:00' }]
                            : d.intervals,
                      }))
                    }}
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  <span className="text-sm font-semibold text-foreground">
                    {DAY_LABELS[day.day]}
                  </span>
                </label>

                {day.isAvailable ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Plus className="h-3.5 w-3.5" />}
                      onClick={() =>
                        updateDay(dayIndex, (d) => ({
                          ...d,
                          intervals: [
                            ...d.intervals,
                            { startTime: '14:00', endTime: '18:00' },
                          ],
                        }))
                      }
                    >
                      Add Shift
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Coffee className="h-3.5 w-3.5" />}
                      onClick={() =>
                        updateDay(dayIndex, (d) => ({
                          ...d,
                          breaks: [
                            ...d.breaks,
                            { startTime: '13:00', endTime: '14:00' },
                          ],
                        }))
                      }
                    >
                      Add Break
                    </Button>
                  </div>
                ) : (
                  <span className="text-xs font-medium text-text-muted">
                    Unavailable
                  </span>
                )}
              </div>

              {day.isAvailable && (
                <div className="space-y-2.5 pl-0 sm:pl-6">
                  {day.intervals.map((interval, idx) => (
                    <div
                      key={`shift-${idx}`}
                      className="flex flex-wrap items-center gap-2 text-xs"
                    >
                      <span className="w-16 font-medium text-text-secondary">
                        Shift {idx + 1}
                      </span>
                      <input
                        type="time"
                        aria-label={`${DAY_LABELS[day.day]} shift ${idx + 1} start`}
                        value={interval.startTime}
                        onChange={(e) =>
                          updateInterval(dayIndex, 'intervals', idx, 'startTime', e.target.value)
                        }
                        className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
                      />
                      <span className="text-text-muted">to</span>
                      <input
                        type="time"
                        aria-label={`${DAY_LABELS[day.day]} shift ${idx + 1} end`}
                        value={interval.endTime}
                        onChange={(e) =>
                          updateInterval(dayIndex, 'intervals', idx, 'endTime', e.target.value)
                        }
                        className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
                      />
                      {day.intervals.length > 1 && (
                        <button
                          type="button"
                          aria-label="Remove shift"
                          onClick={() =>
                            updateDay(dayIndex, (d) => ({
                              ...d,
                              intervals: d.intervals.filter((_, i) => i !== idx),
                            }))
                          }
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-text-muted hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}

                  {day.breaks.map((brk, idx) => (
                    <div
                      key={`break-${idx}`}
                      className="flex flex-wrap items-center gap-2 text-xs"
                    >
                      <span className="w-16 font-medium text-warning-text">
                        Break {idx + 1}
                      </span>
                      <input
                        type="time"
                        aria-label={`${DAY_LABELS[day.day]} break ${idx + 1} start`}
                        value={brk.startTime}
                        onChange={(e) =>
                          updateInterval(dayIndex, 'breaks', idx, 'startTime', e.target.value)
                        }
                        className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
                      />
                      <span className="text-text-muted">to</span>
                      <input
                        type="time"
                        aria-label={`${DAY_LABELS[day.day]} break ${idx + 1} end`}
                        value={brk.endTime}
                        onChange={(e) =>
                          updateInterval(dayIndex, 'breaks', idx, 'endTime', e.target.value)
                        }
                        className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
                      />
                      <button
                        type="button"
                        aria-label="Remove break"
                        onClick={() =>
                          updateDay(dayIndex, (d) => ({
                            ...d,
                            breaks: d.breaks.filter((_, i) => i !== idx),
                          }))
                        }
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-text-muted hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
