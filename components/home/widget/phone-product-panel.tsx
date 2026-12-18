"use client"

import { useState } from "react"
import { checkPhone } from "@/lib/operators"
import { productLabel, productTotal } from "@/lib/ppob/labels"
import { BuyFooter } from "./buy-footer"
import { DenominationGrid } from "./denomination-grid"
import { PhoneField } from "./phone-field"
import type { PrefillTarget } from "./tabs"
import { usePhoneInput } from "./use-phone-input"
import type { WidgetSelection } from "./types"
import { useProducts } from "./use-products"

type Props = { category: "pulsa" | "data"; active: boolean; prefill?: PrefillTarget }

export function PhoneProductPanel({ category, active, prefill }: Props) {
  const { phone, touched, inputProps } = usePhoneInput(prefill?.customerNo)
  const [pickedSku, setPickedSku] = useState<string | null>(prefill?.sku ?? null)

  const check = checkPhone(phone)
  const operator = check.operator
  // Errors that appear while typing would nag, so incomplete numbers only show one after blur.
  const visibleError = check.error && (!check.incomplete || (touched && check.normalized.length > 0)) ? check.error : null

  const { state, retry } = useProducts(operator ? { category, operator: operator.id } : null)

  // A pick made for another operator no longer applies once the number changes.
  const product = state.status === "success" ? state.products.find((item) => item.sku === pickedSku) : undefined
  const selection: WidgetSelection | null =
    product && !check.error ? { sku: product.sku, customerNo: check.normalized, title: productLabel(product), total: productTotal(product) } : null

  const noun = category === "pulsa" ? "pulsa" : "paket data"
  const id = `widget-${category}-phone`

  return (
    <div className="flex flex-col gap-5">
      <PhoneField id={id} label="Nomor HP" inputProps={inputProps} operator={operator} error={visibleError} hint="Operator terdeteksi otomatis dari 4 digit pertama." />
      <DenominationGrid
        name={`${category}-denomination`}
        legend={category === "pulsa" ? "Pilih nominal pulsa" : "Pilih paket data"}
        state={state}
        selectedSku={product?.sku ?? null}
        onSelect={(item) => setPickedSku(item.sku)}
        onRetry={retry}
        emptyMessage={`Masukkan nomor HP, lalu pilihan ${noun} untuk operator Anda muncul di sini.`}
      />
      <BuyFooter active={active} selection={selection} pendingHint={!check.normalized ? "Isi nomor HP dulu" : !product ? `Pilih ${noun} dulu` : "Periksa lagi nomor HP"} />
    </div>
  )
}
