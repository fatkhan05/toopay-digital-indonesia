"use client"

import { CheckIcon } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { MockNotice } from "@/components/shared/mock-notice"
import { formatRupiah } from "@/lib/format"
import { productTotal } from "@/lib/ppob/labels"
import type { Product } from "@/lib/ppob/types"
import type { ProductsState } from "./use-products"

type Props = {
  name: string
  legend: string
  state: ProductsState
  selectedSku: string | null
  onSelect: (product: Product) => void
  onRetry: () => void
  /** What the visitor must do first, shown while there is nothing to load. */
  emptyMessage: string
}

export function DenominationGrid({ name, legend, state, selectedSku, onSelect, onRetry, emptyMessage }: Props) {
  if (state.status === "idle") {
    return <p className="rounded-2xl bg-canvas px-4 py-5 text-[15px] leading-relaxed text-ink-muted">{emptyMessage}</p>
  }

  if (state.status === "loading") {
    return (
      <div role="status" aria-label="Memuat nominal" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-[104px] rounded-xl bg-canvas" />
        ))}
      </div>
    )
  }

  if (state.status === "error") {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl bg-danger-soft px-4 py-4">
        <p className="text-[15px] font-medium text-danger">{state.message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-11 items-center rounded-xl border border-danger/40 bg-white px-4 text-sm font-semibold text-danger hover:border-danger"
        >
          Muat ulang nominal
        </button>
      </div>
    )
  }

  if (state.products.length === 0) {
    return (
      <p className="rounded-2xl bg-canvas px-4 py-5 text-[15px] text-ink-muted">
        Belum ada nominal untuk pilihan ini. Coba operator atau layanan lain, atau hubungi CS.
      </p>
    )
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-sm font-semibold text-ink">{legend}</legend>
      <div className="grid grid-cols-2 gap-2.5 duration-200 animate-in fade-in-0 sm:grid-cols-3">
        {state.products.map((product) => {
          const checked = product.sku === selectedSku
          return (
            <label
              key={product.sku}
              className="relative flex min-h-[104px] flex-col rounded-xl border border-line bg-white p-3 transition-colors hover:border-brand/60 has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-solid has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand/45"
            >
              <input
                type="radio"
                name={name}
                value={product.sku}
                checked={checked}
                onChange={() => onSelect(product)}
                className="sr-only"
              />
              {checked && (
                <span aria-hidden="true" className="absolute top-2.5 right-2.5 inline-flex size-5 items-center justify-center rounded-full bg-brand text-white">
                  <CheckIcon className="size-3.5" strokeWidth={3} />
                </span>
              )}
              <span className="pr-6 text-lg leading-tight font-extrabold text-ink">{product.name}</span>
              {product.description && <span className="text-[13px] text-ink-muted">{product.description}</span>}
              <span className="mt-auto pt-2 text-[15px] font-bold text-brand">
                <span className="sr-only">Bayar </span>
                {formatRupiah(productTotal(product))}
              </span>
              <span className="text-xs text-ink-muted">
                {product.adminFee > 0 ? `termasuk admin ${formatRupiah(product.adminFee)}` : "tanpa biaya admin"}
              </span>
            </label>
          )
        })}
      </div>
      {state.isMock && <MockNotice />}
    </fieldset>
  )
}
