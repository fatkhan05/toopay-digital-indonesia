"use client"

import { useState } from "react"
import { productLabel, productTotal } from "@/lib/ppob/labels"
import type { Product } from "@/lib/ppob/types"
import { BuyFooter } from "./buy-footer"
import { CustomerNumberForm } from "./customer-number-form"
import { DenominationGrid } from "./denomination-grid"
import { InquiryResult } from "./inquiry-result"
import type { WidgetSelection } from "./types"
import { useInquiry } from "./use-inquiry"
import { useProducts } from "./use-products"

export function PlnPanel({ active }: { active: boolean }) {
  const inquiry = useInquiry("pln-prabayar")
  const [picked, setPicked] = useState<Product | null>(null)
  const verified = inquiry.state.status === "success" ? inquiry.state.result : null

  // Token denominations load only after the meter is verified, so the name is always checked first.
  const { state, retry } = useProducts(verified ? { category: "pln" } : null)

  const selection: WidgetSelection | null =
    verified && picked
      ? { sku: picked.sku, customerNo: verified.customerNo, title: productLabel(picked), total: productTotal(picked) }
      : null

  return (
    <div className="flex flex-col gap-5">
      <CustomerNumberForm
        type="pln-prabayar"
        loading={inquiry.state.status === "loading"}
        onSubmit={inquiry.run}
        onEdit={() => {
          if (inquiry.state.status !== "idle") inquiry.reset()
        }}
      />
      <InquiryResult
        state={inquiry.state}
        onRetry={() => {
          if (inquiry.state.status === "error") void inquiry.run(inquiry.state.customerNo)
        }}
      />
      {(verified || inquiry.state.status === "idle") && (
        <DenominationGrid
          name="pln-denomination"
          legend="Pilih nominal token"
          state={state}
          selectedSku={picked?.sku ?? null}
          onSelect={setPicked}
          onRetry={retry}
          emptyMessage="Masukkan nomor meter lalu tekan Cek. Nama pelanggan tampil dulu, baru nominal token."
        />
      )}
      <BuyFooter
        active={active}
        selection={selection}
        pendingHint={verified ? "Pilih nominal token dulu" : "Cek nomor meter dulu"}
      />
    </div>
  )
}
