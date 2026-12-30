import { CalendarCheck2, CheckCircle2, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { ThemeToggle } from '../common/index.ts'

export interface AuthLayoutProps {
  title: string
  description: string
  onBackHome: () => void
  children: ReactNode
  footer?: ReactNode
}

export function AuthLayout({
  title,
  description,
  onBackHome,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground lg:flex-row">
      {/* Decorative SaaS brand panel on desktop */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-primary via-primary to-secondary p-10 text-white lg:flex lg:w-[44%] lg:flex-col lg:justify-between xl:p-14">
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-indigo-950/30 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 text-white backdrop-blur-xs">
              <CalendarCheck2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-xl font-bold tracking-tight">BookEase</span>
          </button>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <h2 className="text-3xl font-bold tracking-tight leading-tight">
            Simplify Scheduling. Grow Your Business.
          </h2>
          <p className="text-sm leading-relaxed text-indigo-100">
            Secure, role-aware appointment management built for Business Owners,
            Customers, and Platform Administrators.
          </p>
          <ul className="space-y-3 text-sm text-indigo-50">
            {[
              'HttpOnly cookie sessions with short-lived JWTs',
              'Role-based access enforced by the backend API',
              'Hashed passwords & expiring reset links',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-200" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-indigo-100/90">
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>© 2026 BookEase. All rights reserved.</span>
        </div>
      </div>

      {/* Form column */}
      <div className="flex flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between px-4 sm:px-8">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg text-sm font-semibold text-foreground lg:invisible focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-secondary text-white">
              <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>BookEase</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBackHome}
              className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-subtle hover:text-foreground"
            >
              Back to Home
            </button>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8 sm:py-10">
          <div className="w-full max-w-md">
            <div className="mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                {description}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-7">
              {children}
            </div>

            {footer && <div className="mt-5 text-center text-sm text-text-secondary">{footer}</div>}
          </div>
        </main>
      </div>
    </div>
  )
}
