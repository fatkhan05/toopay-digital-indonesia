import Link from "next/link"
import { ChevronDownIcon } from "lucide-react"
import type { FaqItem } from "@/data/faq"

/** Native <details>: works before hydration and ships no JavaScript. `name` keeps one answer open at a time. */
export function FaqList({ items, name, idPrefix }: { items: FaqItem[]; name: string; idPrefix: string }) {
  return (
    <div className="rounded-card border border-line bg-white px-5 sm:px-6">
      {items.map((item) => (
        <details key={item.id} id={`${idPrefix}-${item.id}`} name={name} className="group border-line not-last:border-b">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-4 text-left text-base font-bold text-ink hover:text-brand focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-brand/45 [&::-webkit-details-marker]:hidden">
            {item.question}
            <ChevronDownIcon aria-hidden="true" className="size-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" />
          </summary>
          <div className="pb-5 text-[15px] leading-relaxed text-ink-muted">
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
          </div>
        </details>
      ))}
    </div>
  )
}
