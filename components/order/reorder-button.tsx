"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import type { OrderView } from "@/lib/orders/types"

/** New order with the same product and number. The server looks the price (and the bill) up again. */
export function ReorderButton({ orderId }: { orderId: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function reorder() {
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(`/api/orders/${orderId}/reorder`, { method: "POST" })
      const data = (await response.json().catch(() => ({}))) as { order?: OrderView; error?: string }
      if (!response.ok || !data.order) {
        setError(data.error ?? "Pesanan baru belum bisa dibuat. Coba lagi sebentar lagi.")
        setBusy(false)
        return
      }
      // Stay busy through the navigation so a second tap cannot create a second order.
      router.push(`/checkout/${data.order.id}`)
    } catch {
      setError("Koneksi terputus. Periksa internet Anda lalu coba lagi.")
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button type="button" onClick={reorder} disabled={busy}>
        {busy ? "Membuat pesanan..." : "Buat pesanan baru"}
      </Button>
      {error && (
        <p role="alert" className="max-w-sm text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
