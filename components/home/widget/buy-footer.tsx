"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { formatRupiah } from "@/lib/format"
import type { OrderView } from "@/lib/orders/types"
import type { WidgetSelection } from "./types"

type PriceNotice = { selectionKey: string; orderId: string; shownTotal: number; total: number }

const keyOf = (selection: WidgetSelection) => `${selection.sku}:${selection.customerNo}:${selection.zoneId ?? ""}`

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

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ selectionKey: string; message: string } | null>(null)
  const [notice, setNotice] = useState<PriceNotice | null>(null)
  const selectionKey = selection ? keyOf(selection) : null
  // Feedback belongs to the selection it was about: picking something else clears it.
  const currentError = error && error.selectionKey === selectionKey ? error.message : null
  const currentNotice = notice && notice.selectionKey === selectionKey ? notice : null

  // Only the product and the destination number are sent. The order (and its price) is created on the server,
  // and the browser moves on to /checkout/<orderId> so no phone or customer number ends up in a URL.
  async function buy() {
    if (!selection || busy) return
    if (currentNotice) {
      router.push(`/checkout/${currentNotice.orderId}`)
      return
    }
    const key = keyOf(selection)
    setBusy(true)
    setError(null)
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sku: selection.sku, customerNo: selection.customerNo, zoneId: selection.zoneId }),
      })
      const data = (await response.json().catch(() => ({}))) as { order?: OrderView; error?: string }
      if (!response.ok || !data.order) {
        setError({ selectionKey: key, message: data.error ?? "Pesanan belum bisa dibuat. Coba lagi sebentar lagi." })
        setBusy(false)
        return
      }
      if (data.order.quote.total !== selection.total) {
        setNotice({ selectionKey: key, orderId: data.order.id, shownTotal: selection.total, total: data.order.quote.total })
        setBusy(false)
        return
      }
      // Stay busy through the navigation so a second tap cannot create a second order.
      router.push(`/checkout/${data.order.id}`)
    } catch {
      setError({ selectionKey: key, message: "Koneksi terputus. Periksa internet Anda lalu coba lagi." })
      setBusy(false)
    }
  }

  const total = currentNotice ? currentNotice.total : selection?.total
  const label = busy ? "Membuat pesanan..." : currentNotice ? `Lanjut bayar ${formatRupiah(currentNotice.total)}` : buttonLabel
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
          <p className="shrink-0 text-2xl font-extrabold tracking-tight text-ink">{total !== undefined ? formatRupiah(total) : "Rp 0"}</p>
        </div>
        {currentNotice && (
          <p role="status" className="mt-4 rounded-xl bg-pending-soft px-4 py-3 text-sm leading-relaxed text-ink">
            <span className="font-bold">Harga berubah.</span> Total terbaru {formatRupiah(currentNotice.total)}, sebelumnya{" "}
            {formatRupiah(currentNotice.shownTotal)}. Periksa lagi sebelum lanjut.
          </p>
        )}
        <Button type="button" size="lg" className="mt-4 h-13 w-full text-[17px]" disabled={!selection || busy} onClick={buy}>
          {label}
        </Button>
        {currentError && (
          <p role="alert" className="mt-2.5 text-center text-sm font-medium text-danger">
            {currentError}
          </p>
        )}
        <p className="mt-2.5 text-center text-sm text-ink-muted">Tanpa perlu daftar akun</p>
      </div>

      {showBar && (
        <div
          data-buybar="visible"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(19_35_63/0.25)] duration-200 animate-in slide-in-from-bottom-4 md:hidden"
        >
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              {currentError ? (
                <p className="line-clamp-2 text-[13px] font-medium text-danger">{currentError}</p>
              ) : (
                <p className="truncate text-[13px] text-ink-muted">{currentNotice ? "Harga berubah, total terbaru:" : selection.title}</p>
              )}
              <p className="text-lg font-extrabold text-ink">{formatRupiah(total ?? selection.total)}</p>
            </div>
            <Button type="button" size="lg" className="shrink-0" disabled={busy} onClick={buy}>
              {busy ? "Memproses..." : currentNotice ? "Lanjut bayar" : buttonLabel}
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
