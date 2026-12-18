import { Faq } from "@/components/home/faq"
import { Hero } from "@/components/home/hero"
import { HowItWorks } from "@/components/home/how-it-works"
import { PriceTransparency } from "@/components/home/price-transparency"
import { PromoBanner } from "@/components/home/promo-banner"
import { ServiceGrid } from "@/components/home/service-grid"
import { Testimonials } from "@/components/home/testimonials"
import { TrustSection } from "@/components/home/trust-section"
import { getProvider } from "@/lib/ppob/provider"

export default function HomePage() {
  const { isMock } = getProvider()

  return (
    <>
      <Hero isMock={isMock} />
      <ServiceGrid />
      <HowItWorks />
      <PriceTransparency />
      <TrustSection />
      <PromoBanner />
      <Testimonials />
      <Faq />
    </>
  )
}
