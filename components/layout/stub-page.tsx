import Link from "next/link"
import { cn } from "cn"
import { buttonVariants } from "@/components/ui/button"
import { getWhatsAppUrl } from "@/data/site"

/** Honest placeholder for pages that are not built yet. Pages using it must export robots noindex. */
export function StubPage({ title, description }: { title: string; description: string }) {
  const whatsappUrl = getWhatsAppUrl()

  return (
    <section className="mx-auto flex max-w-2xl flex-col items-start px-4 py-16 sm:px-6 sm:py-24">
      <p className="rounded-lg bg-pending-soft px-3 py-1.5 text-sm font-semibold text-pending">Halaman sedang dibangun</p>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h1>
      <p className="mt-3 text-base leading-relaxed text-ink-muted">{description}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/#beli" className={buttonVariants({ size: "lg" })}>
          Kembali ke formulir pembelian
        </Link>
        {whatsappUrl && (
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }), "h-12")}>
            Tanya CS lewat WhatsApp
          </a>
        )}
      </div>
    </section>
  )
}

export const noIndex = { index: false, follow: true } as const
