import { createContext } from 'react'

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger'

export interface ToastOptions {
  title: string
  description?: string
  variant?: ToastVariant
  durationMs?: number
}

export interface ToastItem extends ToastOptions {
  id: string
  variant: ToastVariant
}

export interface ToastContextValue {
  addToast: (options: ToastOptions) => string
  dismissToast: (id: string) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)
