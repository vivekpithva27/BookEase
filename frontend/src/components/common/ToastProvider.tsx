import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { cn } from '../../utils/cn.ts'
import {
  ToastContext,
  type ToastItem,
  type ToastOptions,
  type ToastVariant,
} from './toastContext.ts'

const variantStyles: Record<ToastVariant, string> = {
  info: 'border-primary/25 bg-surface-elevated',
  success: 'border-success-border bg-surface-elevated',
  warning: 'border-warning-border bg-surface-elevated',
  danger: 'border-danger-border bg-surface-elevated',
}

const variantIcons: Record<ToastVariant, ReactNode> = {
  info: <Info className="h-4.5 w-4.5 shrink-0 text-primary" aria-hidden="true" />,
  success: <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-success" aria-hidden="true" />,
  warning: <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-warning" aria-hidden="true" />,
  danger: <AlertCircle className="h-4.5 w-4.5 shrink-0 text-danger" aria-hidden="true" />,
}

let toastSequence = 0

export interface ToastProviderProps {
  children: ReactNode
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timersRef.current.delete(id)
    }
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const addToast = useCallback(
    ({ durationMs = 4500, variant = 'info', ...rest }: ToastOptions) => {
      toastSequence += 1
      const id = `toast-${toastSequence}`

      setToasts((prev) => [...prev.slice(-4), { id, variant, durationMs, ...rest }])

      if (durationMs > 0) {
        const timer = setTimeout(() => {
          dismissToast(id)
        }, durationMs)
        timersRef.current.set(id, timer)
      }

      return id
    },
    [dismissToast],
  )

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      timers.forEach((timer) => clearTimeout(timer))
      timers.clear()
    }
  }, [])

  const value = useMemo(
    () => ({ addToast, dismissToast }),
    [addToast, dismissToast],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 pl-8 sm:right-6 sm:bottom-6 sm:pl-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'animate-toast-enter pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-md',
              variantStyles[toast.variant],
            )}
          >
            <span className="mt-0.5">{variantIcons[toast.variant]}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-text-secondary">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-subtle hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
