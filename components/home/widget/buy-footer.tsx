"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { formatRupiah } from "@/lib/format"
import type { WidgetSelection } from "./types"

type Props = {
  selection: WidgetSelection | null
  /** Tells the visitor what is still missing while the button is disabled. */
  pendingHint: string
  /** Only the visible tab may show the mobile buy bar. */
  active: boolean
  buttonLabel?: string
}

export function BuyFooter({ selection, pendingHint, active, buttonLabel = "Beli Sekarang" }: Props) {
  const router = useRouter()
  const footerRef = useRef<HTMLDivElement>(null)
  const [footerInView, setFooterInView] = useState(true)

  useEffect(() => {
    const node = footerRef.current
    if (!node || !active) return
    const observer = new IntersectionObserver(([entry]) => setFooterInView(entry?.isIntersecting ?? true), {
      rootMargin: "0px 0px -72px 0px",
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [active])

  function buy() {
    if (!selection) return
    router.push(`/checkout?${new URLSearchParams({ sku: selection.sku, no: selection.customerNo })}`)
  }

  const showBar = active && selection !== null && !footerInView

  return (
    <>
      <div ref={footerRef} className="mt-6">
        <div aria-hidden="true" className="struk-divider [--struk-inset:1.25rem] sm:[--struk-inset:1.5rem]" />
        <div className="mt-4 flex items-end justify-between gap-4" aria-live="polite">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">Total bayar</p>
            <p className="truncate text-[13px] text-ink-muted">{selection ? selection.title : pendingHint}</p>
          </div>
          <p className="shrink-0 text-2xl font-extrabold tracking-tight text-ink">{selection ? formatRupiah(selection.total) : "Rp 0"}</p>
        </div>
        <Button type="button" size="lg" className="mt-4 h-13 w-full text-[17px]" disabled={!selection} onClick={buy}>
          {buttonLabel}
        </Button>
        <p className="mt-2.5 text-center text-sm text-ink-muted">Tanpa perlu daftar akun</p>
      </div>

      {showBar && (
        <div
          data-buybar="visible"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(19_35_63/0.25)] duration-200 animate-in slide-in-from-bottom-4 md:hidden"
        >
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] text-ink-muted">{selection.title}</p>
              <p className="text-lg font-extrabold text-ink">{formatRupiah(selection.total)}</p>
            </div>
            <Button type="button" size="lg" className="shrink-0" onClick={buy}>
              {buttonLabel}
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
