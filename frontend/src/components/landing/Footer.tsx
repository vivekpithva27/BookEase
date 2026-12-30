import { CalendarCheck2, Globe, Mail, Share2 } from 'lucide-react'

export interface FooterProps {
  onOpenDesignSystem: () => void
  onNavigateAuth: (route: 'login' | 'get-started') => void
}

export function Footer({ onOpenDesignSystem, onNavigateAuth }: FooterProps) {
  return (
    <footer
      id="contact"
      className="border-t border-border bg-background pt-14 pb-10 text-text-secondary"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand column */}
          <div className="lg:col-span-2">
            <a
              href="#home"
              className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="flex h-8.5 w-8.5 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-secondary text-white shadow-xs">
                <CalendarCheck2 className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <span className="text-lg font-bold tracking-tight text-foreground">
                BookEase
              </span>
            </a>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-text-secondary">
              Simplify Scheduling. Grow Your Business. A modern SaaS platform for
              managing appointments, services, staff, and customer relationships.
            </p>

            <div className="mt-5 flex items-center gap-2.5">
              {[
                { label: 'BookEase Website (placeholder)', icon: Globe },
                { label: 'BookEase Social (placeholder)', icon: Share2 },
                { label: 'Email BookEase (placeholder)', icon: Mail },
              ].map(({ label, icon: Icon }) => (
                <a
                  key={label}
                  href="#contact"
                  aria-label={label}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-secondary transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Product */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              Product
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href="#features" className="transition-colors hover:text-foreground">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="transition-colors hover:text-foreground">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#pricing" className="transition-colors hover:text-foreground">
                  Pricing
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenDesignSystem}
                  className="cursor-pointer transition-colors hover:text-foreground"
                >
                  Design System
                </button>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              Company
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href="#home" className="transition-colors hover:text-foreground">
                  About BookEase
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('login')}
                  className="cursor-pointer transition-colors hover:text-foreground"
                >
                  Login
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('get-started')}
                  className="cursor-pointer transition-colors hover:text-foreground"
                >
                  Get Started
                </button>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href="#contact" className="transition-colors hover:text-foreground">
                  Contact Us
                </a>
              </li>
              <li>
                <span className="text-text-secondary">
                  support@bookease.example
                </span>
              </li>
              <li>
                <span className="text-xs text-text-muted">
                  Placeholder contact address
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-text-muted sm:flex-row">
          <p>© 2026 BookEase. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <a href="#contact" className="transition-colors hover:text-foreground">
              Privacy Policy
            </a>
            <a href="#contact" className="transition-colors hover:text-foreground">
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
