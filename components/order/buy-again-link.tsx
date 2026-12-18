"use client"

import Link from "next/link"
import { PREFILL_KEY, type Prefill } from "@/components/home/widget/tabs"
import type { OrderView } from "@/lib/orders/types"

type Props = { order: Pick<OrderView, "sku" | "customerNo" | "zoneId" | "serviceSlug">; className?: string; children: React.ReactNode }

/**
 * Opens the product form filled with this order's product and number. The number travels in sessionStorage
 * (this tab only, cleared once read), never in the URL.
 */
export function BuyAgainLink({ order, className, children }: Props) {
  function remember() {
    const prefill: Prefill = { sku: order.sku, customerNo: order.customerNo, zoneId: order.zoneId }
    try {
      window.sessionStorage.setItem(PREFILL_KEY, JSON.stringify(prefill))
    } catch {
      // Storage blocked (private mode): the form simply opens empty.
    }
  }

  return (
    <Link href={`/produk/${order.serviceSlug}#beli`} onClick={remember} className={className}>
      {children}
    </Link>
  )
}
