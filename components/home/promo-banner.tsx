import Link from "next/link"
import { visiblePromos } from "@/data/promos"
import { CopyCodeButton } from "./copy-code-button"

export function PromoBanner() {
  const promo = visiblePromos[0]
  if (!promo) return null

  return (
    <section id="promo" aria-labelledby="promo-title" className="scroll-mt-20 py-10 lg:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 rounded-card bg-brand-hover px-5 py-5 text-white sm:px-8 md:flex-row md:items-center md:justify-between md:gap-8">
          <div className="min-w-0">
            <h2 id="promo-title" className="text-2xl leading-tight font-extrabold tracking-tight sm:text-[28px]">
              {promo.headline} <span className="text-yellow">{promo.amount}</span>
            </h2>
            <p className="mt-1 text-[15px] text-brand-soft-strong">
              {promo.condition}. Berlaku s.d. {promo.validUntil}.
            </p>
            <Link
              href={promo.termsHref}
              className="-my-1.5 inline-flex min-h-11 items-center text-[15px] font-semibold text-white underline underline-offset-4 hover:no-underline focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-white"
            >
              S&amp;K berlaku
            </Link>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <p className="rounded-xl border border-dashed border-white/50 px-3.5 py-2 font-mono text-[15px] font-bold tracking-wide">
              <span className="sr-only">Kode promo: </span>
              {promo.code}
            </p>
            <CopyCodeButton code={promo.code} />
          </div>
        </div>
      </div>
    </section>
  )
}
