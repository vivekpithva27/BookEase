import {
  Briefcase,
  Building2,
  Dumbbell,
  Scissors,
  Stethoscope,
} from 'lucide-react'

const CATEGORIES = [
  { name: 'Salons', icon: Scissors },
  { name: 'Clinics', icon: Stethoscope },
  { name: 'Consultants', icon: Briefcase },
  { name: 'Fitness Studios', icon: Dumbbell },
  { name: 'Service Businesses', icon: Building2 },
] as const

export function TrustedBySection() {
  return (
    <section
      aria-label="Business categories supported by BookEase"
      className="border-y border-border bg-background py-10 sm:py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-center text-xs font-semibold tracking-wider text-text-secondary uppercase">
          Designed for appointment-driven teams across industries
        </p>

        <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORIES.map(({ name, icon: Icon }) => (
            <div
              key={name}
              className="flex items-center justify-center gap-2.5 rounded-xl border border-border bg-surface px-4 py-3.5 text-sm font-medium text-text-secondary shadow-xs transition-colors hover:border-border-strong hover:text-foreground"
            >
              <Icon className="h-4.5 w-4.5 shrink-0 text-primary" aria-hidden="true" />
              <span className="whitespace-nowrap">{name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
