"use client"

import { useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { checkPhone } from "@/lib/operators"
import { productLabel, productTotal } from "@/lib/ppob/labels"
import { WALLETS, type Product, type WalletId } from "@/lib/ppob/types"
import { BuyFooter } from "./buy-footer"
import { DenominationGrid } from "./denomination-grid"
import { PhoneField } from "./phone-field"
import type { WidgetSelection } from "./types"
import { useProducts } from "./use-products"

export function EwalletPanel({ active }: { active: boolean }) {
  const [walletId, setWalletId] = useState<WalletId | null>(null)
  const [picked, setPicked] = useState<Product | null>(null)
  const { register, control, formState } = useForm<{ phone: string }>({ defaultValues: { phone: "" }, mode: "onTouched" })
  const phone = useWatch({ control, name: "phone" })

  const wallet = WALLETS.find((item) => item.id === walletId)
  const check = checkPhone(phone)
  const touched = formState.touchedFields.phone === true
  const visibleError = check.error && (!check.incomplete || (touched && check.normalized.length > 0)) ? check.error : null

  const { state, retry } = useProducts(walletId ? { category: "ewallet", wallet: walletId } : null)
  const product = picked && picked.walletId === walletId ? picked : null

  const selection: WidgetSelection | null =
    product && !check.error
      ? { sku: product.sku, customerNo: check.normalized, title: productLabel(product), total: productTotal(product) }
      : null

  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">Pilih e-wallet</legend>
        {/* [WALLET LOGO] Names render as text until logo files exist (public/icons/README.md). */}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {WALLETS.map((item) => (
            <label
              key={item.id}
              className="flex h-11 items-center justify-center rounded-xl border border-line bg-white px-2 text-sm font-bold text-ink transition-colors hover:border-brand/60 has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand has-focus-visible:outline-solid has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand/45"
            >
              <input
                type="radio"
                name="ewallet-provider"
                value={item.id}
                checked={walletId === item.id}
                onChange={() => setWalletId(item.id)}
                className="sr-only"
              />
              {item.name}
            </label>
          ))}
        </div>
      </fieldset>
      <PhoneField
        id="widget-ewallet-phone"
        label={wallet ? `Nomor HP terdaftar di ${wallet.name}` : "Nomor HP terdaftar di e-wallet"}
        registration={register("phone")}
        operator={null}
        showOperator={false}
        error={visibleError}
      />
      <DenominationGrid
        name="ewallet-denomination"
        legend="Pilih nominal saldo"
        state={state}
        selectedSku={product?.sku ?? null}
        onSelect={setPicked}
        onRetry={retry}
        emptyMessage="Pilih e-wallet dulu, lalu nominal saldo muncul di sini."
      />
      <BuyFooter
        active={active}
        selection={selection}
        pendingHint={!walletId ? "Pilih e-wallet dulu" : !product ? "Pilih nominal dulu" : "Isi nomor HP dengan benar"}
      />
    </div>
  )
}
