"use client"

import { useState } from "react"
import { Loader2Icon, TicketPercentIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { promoForm } from "@/lib/forms"
import type { OrderView } from "@/lib/orders/types"

type Props = {
  orderId: string
  appliedCode?: string
  /** Receives the order with the discount the server computed. */
  onChange: (order: OrderView) => void
  disabled?: boolean
}

type Response = { order?: OrderView; error?: string; code?: string }

/** Optional promo code. The browser only sends the code: whether it applies and how much it saves is decided on the server. */
export function PromoField({ orderId, appliedCode, onChange, disabled }: Props) {
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function send(method: "POST" | "DELETE", body?: { code: string }) {
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(`/api/orders/${orderId}/promo`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      })
      const data = (await response.json().catch(() => ({}))) as Response
      if (!response.ok || !data.order) {
        setError(data.error ?? "Kode promo belum bisa diperiksa. Coba lagi sebentar lagi.")
        return
      }
      onChange(data.order)
      if (method === "POST") setCode("")
    } catch {
      setError("Koneksi terputus. Periksa internet Anda lalu coba lagi.")
    } finally {
      setBusy(false)
    }
  }

  function apply(event: React.FormEvent) {
    event.preventDefault()
    const parsed = promoForm.safeParse({ code })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Kode promo tidak valid.")
      return
    }
    void send("POST", parsed.data)
  }

  if (appliedCode) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/25 bg-success-soft px-4 py-3" role="status">
        <p className="flex items-center gap-2 text-[15px] text-ink">
          <TicketPercentIcon className="size-5 text-success" aria-hidden="true" />
          Kode <span className="font-mono font-bold">{appliedCode}</span> dipakai
        </p>
        <Button type="button" variant="outline" size="sm" className="h-11" disabled={busy || disabled} onClick={() => void send("DELETE")}>
          Hapus kode
        </Button>
        {error && (
          <p role="alert" className="w-full text-sm font-medium text-danger">
            {error}
          </p>
        )}
      </div>
    )
  }

  // A nested <form> is not allowed inside the checkout form, so this is a group with its own button.
  return (
    <div role="group" aria-labelledby="promo-label" className="flex flex-col gap-2">
      <label id="promo-label" htmlFor="promo-code" className="text-base font-bold text-ink">
        Kode promo <span className="font-normal text-ink-muted">(opsional)</span>
      </label>
      <div className="flex gap-2">
        <Input
          id="promo-code"
          value={code}
          onChange={(event) => {
            setCode(event.target.value)
            setError(null)
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") apply(event)
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={24}
          placeholder="Masukkan kode"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "promo-error" : undefined}
          className="h-12 min-w-0 flex-1 font-mono uppercase placeholder:font-sans placeholder:normal-case"
        />
        <Button type="button" variant="secondary" className="h-12 min-w-20" disabled={busy || disabled || !code.trim()} onClick={apply}>
          {busy ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          {busy ? <span className="sr-only">Memeriksa</span> : "Pakai"}
        </Button>
      </div>
      {error && (
        <p id="promo-error" role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
