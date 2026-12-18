import { FaqList } from "@/components/shared/faq-list"
import { faq } from "@/data/faq"
import { getWhatsAppUrl, site } from "@/data/site"

export function Faq() {
  const whatsappUrl = getWhatsAppUrl("Halo CS Toopay, saya mau bertanya.")

  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 bg-canvas py-12 lg:py-20">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-16 lg:px-8">
        <div>
          <h2 id="faq-title" className="text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-3xl">
            Yang sering ditanyakan sebelum transaksi
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-muted sm:text-base">
            Belum terjawab?{" "}
            {whatsappUrl ? (
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline-offset-4 hover:underline">
                Tanya CS lewat WhatsApp
              </a>
            ) : (
              <>Tanya CS di {site.email}</>
            )}
            .
          </p>
        </div>
        <FaqList items={faq} name="faq" idPrefix="faq" />
      </div>
    </section>
  )
}
