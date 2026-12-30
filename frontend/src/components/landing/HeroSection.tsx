import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react'
import { Button } from '../common/index.ts'
import { DashboardPreview } from './DashboardPreview.tsx'

export interface HeroSectionProps {
  onStartFree: () => void
}

export function HeroSection({ onStartFree }: HeroSectionProps) {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-surface py-16 sm:py-20 lg:py-24"
    >
      {/* Subtle top radial accent */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[420px] bg-[radial-gradient(ellipse_75%_60%_at_50%_-15%,rgba(79,70,229,0.12),rgba(124,58,237,0.05)_50%,transparent_80%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left copy */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-3.5 py-1.5 text-xs font-medium text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Simplify Scheduling. Grow Your Business.</span>
            </div>

            <h1 className="mt-6 text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
              Manage Appointments{' '}
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                Without the Hassle
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-text-secondary sm:text-lg">
              Everything your business needs to manage bookings, customers, staff,
              and schedules in one simple platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Button
                size="lg"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={onStartFree}
              >
                Start Free
              </Button>
              <a
                href="#features"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface px-5 text-sm font-medium text-foreground shadow-xs transition-colors duration-150 hover:border-border-strong hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Explore Features
              </a>
            </div>

            <ul className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-text-secondary">
              {[
                'No credit card required',
                'Built for multi-staff teams',
                'Quick setup in minutes',
              ].map((item) => (
                <li key={item} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right visual preview */}
          <div className="lg:col-span-6">
            <DashboardPreview />
          </div>
        </div>
      </div>
    </section>
  )
}
