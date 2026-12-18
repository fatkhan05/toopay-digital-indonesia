"use client"

import { useCallback, useEffect, useEffectEvent, useState } from "react"
import { checkPhone } from "@/lib/operators"
import { productLabel, productTotal } from "@/lib/ppob/labels"
import { WALLETS, type WalletId } from "@/lib/ppob/types"
import { BuyFooter } from "./buy-footer"
import { DenominationGrid } from "./denomination-grid"
import { InquiryResult } from "./inquiry-result"
import { PhoneField } from "./phone-field"
import type { PrefillTarget } from "./tabs"
import { usePhoneInput } from "./use-phone-input"
import type { WidgetSelection } from "./types"
import { useAccountCheck } from "./use-inquiry"
import { useProducts } from "./use-products"

export function EwalletPanel({ active, prefill }: { active: boolean; prefill?: PrefillTarget }) {
  const [walletId, setWalletId] = useState<WalletId | null>(prefill?.walletId ?? null)
  const [pickedSku, setPickedSku] = useState<string | null>(prefill?.sku ?? null)
  const { phone, touched, inputProps } = usePhoneInput(prefill?.customerNo)
  const account = useAccountCheck()
  // The account check answers for one wallet + number; anything else on screen ignores it.
  const [checkedKey, setCheckedKey] = useState<string | null>(null)

  const wallet = WALLETS.find((item) => item.id === walletId)
  const check = checkPhone(phone)
  const visibleError = check.error && (!check.incomplete || (touched && check.normalized.length > 0)) ? check.error : null
  const key = walletId && !check.error ? `${walletId}:${check.normalized}` : null

  const runCheck = useEffectEvent((target: string, id: WalletId, customerNo: string) => {
    setCheckedKey(target)
    void account.run({ kind: "ewallet", walletId: id, customerNo })
  })

  // The holder's name is checked as soon as wallet and number are complete, after a short pause in typing.
  useEffect(() => {
    if (!key || !walletId) return
    const timer = window.setTimeout(() => runCheck(key, walletId, check.normalized), 400)
    return () => window.clearTimeout(timer)
  }, [key, walletId, check.normalized])

  const accountState = checkedKey === key ? account.state : ({ status: "idle" } as const)
  const verified = accountState.status === "success"

  const { state, retry } = useProducts(walletId ? { category: "ewallet", wallet: walletId } : null)
  const product = state.status === "success" ? state.products.find((item) => item.sku === pickedSku) : undefined

  const selection: WidgetSelection | null =
    product && verified ? { sku: product.sku, customerNo: check.normalized, title: productLabel(product), total: productTotal(product) } : null

  // A wallet tapped before hydration is checked in the DOM but never fired onChange: adopt it on mount.
  const adoptChecked = useCallback((node: HTMLFieldSetElement | null) => {
    const value = node?.querySelector<HTMLInputElement>("input:checked")?.value as WalletId | undefined
    if (value) setWalletId((current) => current ?? value)
  }, [])

  const pendingHint = !walletId ? "Pilih e-wallet dulu" : check.error ? "Isi nomor HP dengan benar" : !verified ? "Tunggu nama akun tampil" : "Pilih nominal dulu"

  return (
    <div className="flex flex-col gap-5">
      <fieldset ref={adoptChecked}>
        <legend className="mb-2 text-sm font-semibold text-ink">Pilih e-wallet</legend>
        {/* [WALLET LOGO] Names render as text until logo files exist (public/icons/README.md). */}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {WALLETS.map((item) => (
            <label
              key={item.id}
              className="flex h-11 items-center justify-center rounded-xl border border-line bg-white px-2 text-sm font-bold text-ink transition-colors hover:border-brand/60 has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand has-focus-visible:outline-solid has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand/45"
            >
              <input type="radio" name="ewallet-provider" value={item.id} checked={walletId === item.id} onChange={() => setWalletId(item.id)} className="sr-only" />
              {item.name}
            </label>
          ))}
        </div>
      </fieldset>
      <PhoneField
        id="widget-ewallet-phone"
        label={wallet ? `Nomor HP terdaftar di ${wallet.name}` : "Nomor HP terdaftar di e-wallet"}
        inputProps={inputProps}
        operator={null}
        showOperator={false}
        error={visibleError}
        hint="Nama pemilik akun tampil di bawah sebelum Anda bayar."
      />
      <InquiryResult state={accountState} foundLabel="Akun ditemukan" confirmHint="Pastikan ini akun yang mau diisi saldonya." />
      <DenominationGrid
        name="ewallet-denomination"
        legend="Pilih nominal saldo"
        state={state}
        selectedSku={product?.sku ?? null}
        onSelect={(item) => setPickedSku(item.sku)}
        onRetry={retry}
        emptyMessage="Pilih e-wallet dulu, lalu nominal saldo muncul di sini."
      />
      <BuyFooter active={active} selection={selection} pendingHint={pendingHint} />
    </div>
  )
}
