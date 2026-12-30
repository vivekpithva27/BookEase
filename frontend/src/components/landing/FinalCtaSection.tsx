import { ArrowRight } from 'lucide-react'

export interface FinalCtaSectionProps {
  onGetStarted: () => void
}

export function FinalCtaSection({ onGetStarted }: FinalCtaSectionProps) {
  return (
    <section className="bg-surface py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary to-secondary px-6 py-14 text-center text-white shadow-lg sm:px-12 sm:py-16">
          {/* Subtle decorative highlight */}
          <div
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/10 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-indigo-950/25 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to Simplify Your Scheduling?
            </h2>
            <p className="mt-4 text-base leading-relaxed text-indigo-100 sm:text-lg">
              Take control of your appointments and spend more time growing your
              business.
            </p>
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-primary shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Get Started Today</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
