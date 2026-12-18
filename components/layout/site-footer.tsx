import Link from "next/link"
import { Suspense } from "react"
import { services } from "@/data/products"
import { formatWhatsAppDisplay, getWhatsAppNumber, getWhatsAppUrl, isDevelopment, site } from "@/data/site"
import { CopyrightYear } from "./copyright-year"
import { Logo } from "./logo"
import { NewsletterLazy } from "./newsletter-lazy"

const isPlaceholder = (value: string) => value.startsWith("[")

const infoLinks = [
  { href: "/tentang-kami", label: "Tentang Kami" },
  { href: "/cek-status", label: "Cek Status Transaksi" },
  { href: "/syarat-ketentuan", label: "Syarat & Ketentuan" },
  { href: "/kebijakan-privasi", label: "Kebijakan Privasi" },
  { href: "/kebijakan-refund", label: "Kebijakan Refund" },
]

const linkClass =
  "inline-flex min-h-11 items-center text-[15px] text-navy-muted hover:text-white focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-white sm:min-h-9"

function ContactRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[7.5rem_1fr] sm:gap-3">
      <dt className="text-sm font-semibold text-white">{label}</dt>
      <dd className="text-[15px] text-navy-muted">{children}</dd>
    </div>
  )
}

export function SiteFooter() {
  const whatsappNumber = getWhatsAppNumber()
  const whatsappUrl = getWhatsAppUrl()
  const socials = site.social.filter((social) => social.href)
  const badges = site.badges.filter((badge) => badge.enabled)
  const showNewsletter = site.newsletterEnabled || isDevelopment

  return (
    <footer className="bg-navy text-white print:hidden">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-12 pb-8 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:pt-16">
        <section aria-labelledby="footer-company" className="lg:col-span-5">
          <Logo tone="light" />
          <h2 id="footer-company" className="mt-4 text-base font-bold text-white">
            {site.legalName}
          </h2>
          <dl className="mt-4 flex flex-col gap-3">
            <ContactRow label="Alamat">{site.address}</ContactRow>
            <ContactRow label="WhatsApp CS">
              {whatsappUrl && whatsappNumber ? (
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-white underline-offset-4 hover:underline">
                  {formatWhatsAppDisplay(whatsappNumber)}
                </a>
              ) : (
                "[NOMOR WHATSAPP CS]"
              )}
            </ContactRow>
            <ContactRow label="Email">
              {isPlaceholder(site.email) ? (
                site.email
              ) : (
                <a href={`mailto:${site.email}`} className="font-semibold text-white underline-offset-4 hover:underline">
                  {site.email}
                </a>
              )}
            </ContactRow>
            <ContactRow label="Jam layanan">{site.operatingHours}</ContactRow>
          </dl>
          {socials.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-x-5" aria-label="Media sosial Toopay">
              {socials.map((social) => (
                <li key={social.id}>
                  <a href={social.href ?? undefined} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    {social.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <nav aria-label="Layanan" className="lg:col-span-2">
          <h2 className="text-sm font-bold text-white">Layanan</h2>
          <ul className="mt-2">
            {services.map((service) => (
              <li key={service.slug}>
                <Link href={`/produk/${service.slug}`} className={linkClass}>
                  {service.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Informasi" className="lg:col-span-2">
          <h2 className="text-sm font-bold text-white">Informasi</h2>
          <ul className="mt-2">
            {infoLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={linkClass}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {showNewsletter && (
          <section aria-labelledby="footer-newsletter" className="lg:col-span-3">
            <h2 id="footer-newsletter" className="text-sm font-bold text-white">
              Info promo
            </h2>
            <p className="mt-2 mb-4 text-[15px] text-navy-muted">Kabar promo dan perubahan harga, paling banyak sebulan sekali.</p>
            <NewsletterLazy isTestMode={!site.newsletterEnabled} />
          </section>
        )}
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-sm text-navy-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            &copy;{" "}
            <Suspense fallback={null}>
              <CopyrightYear />
            </Suspense>{" "}
            {site.legalName}. Semua hak dilindungi.
          </p>
          {badges.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Sertifikasi dan pendaftaran">
              {badges.map((badge) => (
                <li key={badge.id}>
                  {badge.href ? (
                    <a href={badge.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center rounded-lg border border-white/25 px-3 font-semibold text-white hover:border-white">
                      {badge.label}
                    </a>
                  ) : (
                    <span className="inline-flex min-h-9 items-center rounded-lg border border-white/25 px-3 font-semibold text-white">{badge.label}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </footer>
  )
}
