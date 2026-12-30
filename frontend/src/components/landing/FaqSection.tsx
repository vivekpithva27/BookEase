import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { cn } from '../../utils/cn.ts'

const FAQ_ITEMS = [
  {
    id: 'what-is',
    question: 'What is BookEase?',
    answer:
      'BookEase is a SaaS appointment and booking management platform designed to help service businesses manage schedules, staff, customers, services, and bookings from one organized workspace.',
  },
  {
    id: 'who-can-use',
    question: 'Who can use BookEase?',
    answer:
      'BookEase is built for appointment-based businesses such as salons, clinics, consultants, fitness studios, and local service providers, supporting Business Owners, Customers, and Platform Administrators.',
  },
  {
    id: 'online-booking',
    question: 'Can customers book online?',
    answer:
      'Yes. Customers will be able to browse available services, check open time slots, and submit appointments online without needing to call or message back and forth.',
  },
  {
    id: 'multiple-staff',
    question: 'Can I manage multiple staff members?',
    answer:
      'Yes. The platform architecture supports multiple staff profiles, service assignments, and individual availability schedules so teams can avoid overlapping bookings.',
  },
  {
    id: 'change-cancel',
    question: 'Can I change or cancel appointments?',
    answer:
      'Yes. Appointment rescheduling and cancellation workflows are part of the core booking model so businesses and customers can keep schedules accurate when plans change.',
  },
] as const

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id)

  return (
    <section className="border-t border-border bg-background py-20 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            FAQ
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-4 text-base leading-relaxed text-text-secondary">
            Quick answers to common questions about the BookEase platform.
          </p>
        </div>

        <div className="mt-12 space-y-3">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id
            const panelId = `faq-panel-${item.id}`
            const triggerId = `faq-trigger-${item.id}`
            return (
              <div
                key={item.id}
                className={cn(
                  'overflow-hidden rounded-xl border bg-surface transition-colors',
                  isOpen ? 'border-primary/40 shadow-xs' : 'border-border hover:border-border-strong',
                )}
              >
                <button
                  id={triggerId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary sm:px-6"
                >
                  <span className="text-sm font-semibold text-foreground sm:text-base">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-4.5 w-4.5 shrink-0 text-text-muted transition-transform duration-200',
                      isOpen && 'rotate-180 text-primary',
                    )}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="border-t border-border/70 px-5 pt-3 pb-5 text-sm leading-relaxed text-text-secondary sm:px-6"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
