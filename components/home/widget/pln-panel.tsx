"use client"

import { useState } from "react"
import { productLabel, productTotal } from "@/lib/ppob/labels"
import { BuyFooter } from "./buy-footer"
import { CustomerNumberForm } from "./customer-number-form"
import { DenominationGrid } from "./denomination-grid"
import { InquiryResult } from "./inquiry-result"
import type { PrefillTarget } from "./tabs"
import type { WidgetSelection } from "./types"
import { useInquiry } from "./use-inquiry"
import { useProducts } from "./use-products"

export function PlnPanel({ active, prefill }: { active: boolean; prefill?: PrefillTarget }) {
  const inquiry = useInquiry("pln-prabayar")
  const [pickedSku, setPickedSku] = useState<string | null>(prefill?.sku ?? null)
  const verified = inquiry.state.status === "success" ? inquiry.state.result : null

  // Token denominations load only after the meter is verified, so the name is always checked first.
  const { state, retry } = useProducts(verified ? { category: "pln" } : null)
  const picked = state.status === "success" ? state.products.find((item) => item.sku === pickedSku) : undefined

  const selection: WidgetSelection | null =
    verified && picked ? { sku: picked.sku, customerNo: verified.customerNo, title: productLabel(picked), total: productTotal(picked) } : null

  return (
    <div className="flex flex-col gap-5">
      <CustomerNumberForm
        type="pln-prabayar"
        loading={inquiry.state.status === "loading"}
        onSubmit={(customerNo) => void inquiry.run(customerNo)}
        onEdit={() => {
          if (inquiry.state.status !== "idle") inquiry.reset()
        }}
        defaultValue={prefill?.customerNo}
      />
      <InquiryResult state={inquiry.state} />
      {(verified || inquiry.state.status === "idle") && (
        <DenominationGrid
          name="pln-denomination"
          legend="Pilih nominal token"
          state={state}
          selectedSku={picked?.sku ?? null}
          onSelect={(item) => setPickedSku(item.sku)}
          onRetry={retry}
          emptyMessage="Masukkan nomor meter lalu tekan Cek. Nama pelanggan tampil dulu, baru nominal token."
        />
      )}
      <BuyFooter active={active} selection={selection} pendingHint={verified ? "Pilih nominal token dulu" : "Cek nomor meter dulu"} />
    </div>
  )
}
