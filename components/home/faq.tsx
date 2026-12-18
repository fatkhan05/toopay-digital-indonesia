import Link from "next/link"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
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
        <Accordion type="single" collapsible className="rounded-card border border-line bg-white px-5 sm:px-6">
          {faq.map((item) => (
            <AccordionItem key={item.id} value={item.id} id={`faq-${item.id}`} className="border-line">
              <AccordionTrigger className="min-h-14 items-center py-4 text-left text-base font-bold text-ink hover:text-brand hover:no-underline focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-brand/45 [&_svg]:size-5 [&_svg]:text-ink-muted">
                {item.question}
              </AccordionTrigger>
              <AccordionContent className="pb-5 text-[15px] leading-relaxed text-ink-muted">
                {item.answer.map((paragraph) => (
                  <p key={paragraph} className="mt-2 first:mt-0">
                    {paragraph}
                  </p>
                ))}
                {item.link && (
                  <Link href={item.link.href} className="mt-2 inline-flex min-h-11 items-center font-semibold text-brand underline-offset-4 hover:underline">
                    {item.link.label}
                  </Link>
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
