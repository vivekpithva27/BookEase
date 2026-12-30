import { AlertCircle, CalendarOff, Plus, Save, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useToast } from '../../hooks/useToast.ts'
import { ApiClientError } from '../../services/api.ts'
import {
  createHoliday,
  deleteHoliday,
  getBusinessHours,
  listHolidays,
  updateBusinessHours,
} from '../../services/calendarApi.ts'
import type {
  BusinessDayHours,
  HolidayItem,
  SpecialWorkingHours,
} from '../../types/calendar.ts'
import { DAY_LABELS } from '../../types/staff.ts'
import { Button, Input, LoadingBlock, Modal, Tabs } from '../common/index.ts'

export interface BusinessAvailabilityModalProps {
  open: boolean
  onClose: () => void
  onSaved: () => void
}

export function BusinessAvailabilityModal({
  open,
  onClose,
  onSaved,
}: BusinessAvailabilityModalProps) {
  const { addToast } = useToast()

  const [tab, setTab] = useState<'weekly' | 'special' | 'holidays'>('weekly')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [timezone, setTimezone] = useState('Asia/Kolkata')
  const [weeklyHours, setWeeklyHours] = useState<BusinessDayHours[]>([])
  const [specialHours, setSpecialHours] = useState<SpecialWorkingHours[]>([])
  const [holidays, setHolidays] = useState<HolidayItem[]>([])

  // New special hour form
  const [spDate, setSpDate] = useState('')
  const [spClosed, setSpClosed] = useState(false)
  const [spOpen, setSpOpen] = useState('10:00')
  const [spClose, setSpClose] = useState('16:00')
  const [spNote, setSpNote] = useState('')

  // New holiday form
  const [holTitle, setHolTitle] = useState('')
  const [holDate, setHolDate] = useState('')
  const [holFullDay, setHolFullDay] = useState(true)
  const [holStart, setHolStart] = useState('12:00')
  const [holEnd, setHolEnd] = useState('15:00')
  const [holSaving, setHolSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    let mounted = true
    Promise.all([getBusinessHours(), listHolidays()])
      .then(([bhRes, holRes]) => {
        if (!mounted) return
        setTimezone(bhRes.data.businessHours.timezone)
        setWeeklyHours(bhRes.data.businessHours.weeklyHours)
        setSpecialHours(bhRes.data.businessHours.specialHours)
        setHolidays(holRes.data.holidays)
        setError(null)
      })
      .catch((err: unknown) => {
        if (mounted) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'Failed to load business availability.',
          )
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [open])

  const handleSaveHours = async () => {
    setSaving(true)
    setError(null)
    try {
      await updateBusinessHours({
        timezone,
        weeklyHours,
        specialHours,
      })
      addToast({
        variant: 'success',
        title: 'Business availability saved',
        description: 'Staff working hours were preserved.',
      })
      onSaved()
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to save business hours.',
      )
    } finally {
      setSaving(false)
    }
  }

  const handleAddSpecialHour = () => {
    if (!spDate) return
    setSpecialHours((prev) => [
      ...prev.filter((s) => s.date !== spDate),
      {
        date: spDate,
        isClosed: spClosed,
        openTime: spOpen,
        closeTime: spClose,
        breaks: [],
        note: spNote.trim(),
      },
    ])
    setSpDate('')
    setSpNote('')
  }

  const handleAddHoliday = async () => {
    if (!holTitle.trim() || !holDate) return
    setHolSaving(true)
    setError(null)
    try {
      const res = await createHoliday({
        title: holTitle.trim(),
        date: holDate,
        isFullDay: holFullDay,
        startTime: holStart,
        endTime: holEnd,
      })
      setHolidays((prev) => [...prev, res.data.holiday])
      setHolTitle('')
      setHolDate('')
      addToast({ variant: 'success', title: 'Holiday added' })
      onSaved()
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to add holiday.',
      )
    } finally {
      setHolSaving(false)
    }
  }

  const handleDeleteHoliday = async (id: string) => {
    try {
      await deleteHoliday(id)
      setHolidays((prev) => prev.filter((h) => h.id !== id))
      addToast({ variant: 'info', title: 'Holiday removed' })
      onSaved()
    } catch (err) {
      addToast({
        variant: 'danger',
        title: 'Delete failed',
        description:
          err instanceof ApiClientError ? err.message : 'Unable to remove holiday.',
      })
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Business Availability & Holidays"
      description="Configure business opening hours, special dates, and holidays without overwriting staff schedules."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {tab !== 'holidays' && (
            <Button
              leftIcon={<Save className="h-4 w-4" />}
              loading={saving}
              onClick={() => void handleSaveHours()}
            >
              Save Business Hours
            </Button>
          )}
        </>
      }
    >
      {loading ? (
        <LoadingBlock title="Loading business hours..." />
      ) : (
        <div className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-soft px-3.5 py-2.5 text-xs text-danger-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Tabs
            variant="pill"
            activeTab={tab}
            onChange={(id) => setTab(id as 'weekly' | 'special' | 'holidays')}
            items={[
              { id: 'weekly', label: 'Weekly Hours' },
              { id: 'special', label: 'Special Hours', badge: specialHours.length },
              { id: 'holidays', label: 'Holidays', badge: holidays.length },
            ]}
          />

          {tab === 'weekly' && (
            <div className="space-y-3">
              <Input
                label="Business Timezone (IANA)"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                hint="e.g., Asia/Kolkata, America/New_York, Europe/London"
              />
              <div className="divide-y divide-border rounded-xl border border-border">
                {weeklyHours.map((day, idx) => (
                  <div
                    key={day.day}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 text-xs"
                  >
                    <label className="inline-flex w-32 cursor-pointer items-center gap-2 font-medium text-foreground">
                      <input
                        type="checkbox"
                        checked={!day.isClosed}
                        onChange={(e) =>
                          setWeeklyHours((prev) =>
                            prev.map((d, i) =>
                              i === idx ? { ...d, isClosed: !e.target.checked } : d,
                            ),
                          )
                        }
                        className="h-4 w-4 rounded border-border accent-primary"
                      />
                      <span>{DAY_LABELS[day.day]}</span>
                    </label>

                    {day.isClosed ? (
                      <span className="text-text-muted">Closed</span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="time"
                          value={day.openTime}
                          onChange={(e) =>
                            setWeeklyHours((prev) =>
                              prev.map((d, i) =>
                                i === idx ? { ...d, openTime: e.target.value } : d,
                              ),
                            )
                          }
                          className="h-8 rounded-lg border border-border bg-surface px-2 text-xs text-foreground"
                        />
                        <span className="text-text-muted">to</span>
                        <input
                          type="time"
                          value={day.closeTime}
                          onChange={(e) =>
                            setWeeklyHours((prev) =>
                              prev.map((d, i) =>
                                i === idx ? { ...d, closeTime: e.target.value } : d,
                              ),
                            )
                          }
                          className="h-8 rounded-lg border border-border bg-surface px-2 text-xs text-foreground"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'special' && (
            <div className="space-y-4">
              <div className="grid gap-3 rounded-xl border border-border bg-background/50 p-3.5 sm:grid-cols-2">
                <Input
                  label="Date"
                  type="date"
                  value={spDate}
                  onChange={(e) => setSpDate(e.target.value)}
                />
                <Input
                  label="Note (optional)"
                  placeholder="e.g., Extended weekend hours"
                  value={spNote}
                  onChange={(e) => setSpNote(e.target.value)}
                />
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={spClosed}
                    onChange={(e) => setSpClosed(e.target.checked)}
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  <span>Closed all day on this date</span>
                </label>
                {!spClosed && (
                  <>
                    <Input
                      label="Open Time"
                      type="time"
                      value={spOpen}
                      onChange={(e) => setSpOpen(e.target.value)}
                    />
                    <Input
                      label="Close Time"
                      type="time"
                      value={spClose}
                      onChange={(e) => setSpClose(e.target.value)}
                    />
                  </>
                )}
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                    onClick={handleAddSpecialHour}
                  >
                    Add / Update Special Date
                  </Button>
                </div>
              </div>

              {specialHours.length > 0 && (
                <ul className="divide-y divide-border rounded-xl border border-border text-xs">
                  {specialHours.map((s) => (
                    <li
                      key={s.date}
                      className="flex items-center justify-between px-3.5 py-2.5"
                    >
                      <div>
                        <p className="font-semibold text-foreground">{s.date}</p>
                        <p className="text-text-secondary">
                          {s.isClosed ? 'Closed' : `${s.openTime}–${s.closeTime}`}
                          {s.note ? ` · ${s.note}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="Remove special date"
                        onClick={() =>
                          setSpecialHours((prev) =>
                            prev.filter((item) => item.date !== s.date),
                          )
                        }
                        className="cursor-pointer rounded-lg p-1.5 text-text-muted hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === 'holidays' && (
            <div className="space-y-4">
              <div className="grid gap-3 rounded-xl border border-border bg-background/50 p-3.5 sm:grid-cols-2">
                <Input
                  label="Holiday Title"
                  placeholder="e.g., Public Holiday"
                  value={holTitle}
                  onChange={(e) => setHolTitle(e.target.value)}
                />
                <Input
                  label="Date"
                  type="date"
                  value={holDate}
                  onChange={(e) => setHolDate(e.target.value)}
                />
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={holFullDay}
                    onChange={(e) => setHolFullDay(e.target.checked)}
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  <span>Full-day holiday</span>
                </label>
                {!holFullDay && (
                  <>
                    <Input
                      label="Start Time"
                      type="time"
                      value={holStart}
                      onChange={(e) => setHolStart(e.target.value)}
                    />
                    <Input
                      label="End Time"
                      type="time"
                      value={holEnd}
                      onChange={(e) => setHolEnd(e.target.value)}
                    />
                  </>
                )}
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    loading={holSaving}
                    leftIcon={<CalendarOff className="h-3.5 w-3.5" />}
                    onClick={() => void handleAddHoliday()}
                  >
                    Add Holiday
                  </Button>
                </div>
              </div>

              {holidays.length > 0 && (
                <ul className="divide-y divide-border rounded-xl border border-border text-xs">
                  {holidays.map((h) => (
                    <li
                      key={h.id}
                      className="flex items-center justify-between px-3.5 py-2.5"
                    >
                      <div>
                        <p className="font-semibold text-foreground">
                          {h.title} ({h.date})
                        </p>
                        <p className="text-text-secondary">
                          {h.isFullDay
                            ? 'Full day'
                            : `${h.startTime}–${h.endTime}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="Delete holiday"
                        onClick={() => void handleDeleteHoliday(h.id)}
                        className="cursor-pointer rounded-lg p-1.5 text-text-muted hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
