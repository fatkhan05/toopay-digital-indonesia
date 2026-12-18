"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import type { OrderView } from "@/lib/orders/types"
import { ORDER_CHANGED_EVENT } from "./use-order"

const OUTCOMES = [
  { outcome: "berhasil", label: "Simulasikan berhasil" },
  { outcome: "gagal", label: "Simulasikan gagal" },
  { outcome: "kedaluwarsa", label: "Simulasikan kedaluwarsa" },
] as const

/**
 * Development only: the server page renders it only when NODE_ENV is development, so production never ships it.
 * It posts to the dev endpoint, which applies the same server-side payment event as the real webhook, then
 * tells the payment panel to show the new state.
 */
export function PaymentSimulator({ orderId }: { orderId: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function simulate(outcome: (typeof OUTCOMES)[number]["outcome"]) {
    setBusy(true)
    setError(null)
    try {
      const response = await fetch("/api/dev/simulate-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, outcome }),
      })
      const data = (await response.json().catch(() => ({}))) as { order?: OrderView; error?: string }
      if (data.order) window.dispatchEvent(new CustomEvent<OrderView>(ORDER_CHANGED_EVENT, { detail: data.order }))
      else setError(data.error ?? `Simulasi gagal (${response.status}).`)
    } catch {
      setError("Simulasi gagal: server tidak menjawab.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="simulator-title" data-testid="payment-simulator" className="rounded-card border-2 border-dashed border-line-strong bg-white p-5 print:hidden">
      <h2 id="simulator-title" className="text-sm font-bold text-ink">
        Simulator pembayaran <span className="font-normal text-ink-muted">(hanya development)</span>
      </h2>
      <p className="mt-1 text-[13px] leading-snug text-ink-muted">
        Menggantikan webhook payment gateway. Nomor tujuan berakhiran 1111 membuat penyedia menolak transaksi setelah dibayar, untuk menguji refund.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {OUTCOMES.map((item) => (
          <Button key={item.outcome} type="button" variant="outline" disabled={busy} onClick={() => simulate(item.outcome)}>
            {item.label}
          </Button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </section>
  )
}
