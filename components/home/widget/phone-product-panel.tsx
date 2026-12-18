"use client"

import { useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { checkPhone } from "@/lib/operators"
import { productLabel, productTotal } from "@/lib/ppob/labels"
import type { Product } from "@/lib/ppob/types"
import { BuyFooter } from "./buy-footer"
import { DenominationGrid } from "./denomination-grid"
import { PhoneField } from "./phone-field"
import type { WidgetSelection } from "./types"
import { useProducts } from "./use-products"

type Props = { category: "pulsa" | "data"; active: boolean }

export function PhoneProductPanel({ category, active }: Props) {
  const { register, control, formState } = useForm<{ phone: string }>({ defaultValues: { phone: "" }, mode: "onTouched" })
  const phone = useWatch({ control, name: "phone" })
  const [picked, setPicked] = useState<Product | null>(null)

  const check = checkPhone(phone)
  const operator = check.operator
  // Errors that appear while typing would nag, so incomplete numbers only show one after blur.
  const touched = formState.touchedFields.phone === true
  const visibleError = check.error && (!check.incomplete || (touched && check.normalized.length > 0)) ? check.error : null

  const { state, retry } = useProducts(operator ? { category, operator: operator.id } : null)

  // A pick made for another operator no longer applies once the number changes.
  const product = picked && picked.operatorId === operator?.id ? picked : null
  const selection: WidgetSelection | null =
    product && !check.error
      ? { sku: product.sku, customerNo: check.normalized, title: productLabel(product), total: productTotal(product) }
      : null

  const noun = category === "pulsa" ? "pulsa" : "paket data"
  const id = `widget-${category}-phone`

  return (
    <div className="flex flex-col gap-5">
      <PhoneField
        id={id}
        label="Nomor HP"
        registration={register("phone")}
        operator={operator}
        error={visibleError}
        hint="Operator terdeteksi otomatis dari 4 digit pertama."
      />
      <DenominationGrid
        name={`${category}-denomination`}
        legend={category === "pulsa" ? "Pilih nominal pulsa" : "Pilih paket data"}
        state={state}
        selectedSku={product?.sku ?? null}
        onSelect={setPicked}
        onRetry={retry}
        emptyMessage={`Masukkan nomor HP, lalu pilihan ${noun} untuk operator Anda muncul di sini.`}
      />
      <BuyFooter
        active={active}
        selection={selection}
        pendingHint={!check.normalized ? "Isi nomor HP dulu" : !product ? `Pilih ${noun} dulu` : "Periksa lagi nomor HP"}
      />
    </div>
  )
}
