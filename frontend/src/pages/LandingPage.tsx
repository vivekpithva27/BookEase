import {
  BenefitsSection,
  FaqSection,
  FeaturesSection,
  FinalCtaSection,
  Footer,
  HeroSection,
  HowItWorksSection,
  Navbar,
  PricingSection,
  TestimonialsSection,
  TrustedBySection,
} from '../components/landing/index.ts'

export interface LandingPageProps {
  onNavigateAuth: (route: 'login' | 'get-started') => void
  onOpenDesignSystem: () => void
}

export function LandingPage({
  onNavigateAuth,
  onOpenDesignSystem,
}: LandingPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-foreground">
      <Navbar onNavigateAuth={onNavigateAuth} />

      <main className="flex-1">
        <HeroSection onStartFree={() => onNavigateAuth('get-started')} />
        <TrustedBySection />
        <FeaturesSection />
        <HowItWorksSection />
        <BenefitsSection />
        <PricingSection onSelectPlan={() => onNavigateAuth('get-started')} />
        <TestimonialsSection />
        <FaqSection />
        <FinalCtaSection onGetStarted={() => onNavigateAuth('get-started')} />
      </main>

      <Footer
        onNavigateAuth={onNavigateAuth}
        onOpenDesignSystem={onOpenDesignSystem}
      />
    </div>
  )
}
