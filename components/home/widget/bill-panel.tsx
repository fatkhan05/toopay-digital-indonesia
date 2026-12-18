"use client"

import { useState } from "react"
import { ChevronDownIcon } from "lucide-react"
import { MockNotice } from "@/components/shared/mock-notice"
import { formatRupiah } from "@/lib/format"
import type { BillType } from "@/lib/ppob/types"
import { BILL_RULES } from "@/lib/validations"
import { BuyFooter } from "./buy-footer"
import { CustomerNumberForm } from "./customer-number-form"
import { InquiryResult } from "./inquiry-result"
import type { WidgetSelection } from "./types"
import { useInquiry } from "./use-inquiry"

const BILL_TYPES: Exclude<BillType, "pln-prabayar">[] = ["pln-pascabayar", "bpjs", "pdam", "internet"]

function BillInquiry({ type, active, isMock }: { type: BillType; active: boolean; isMock: boolean }) {
  const inquiry = useInquiry(type)
  const verified = inquiry.state.status === "success" ? inquiry.state.result : null
  const bill = verified?.bill

  const selection: WidgetSelection | null =
    verified && bill
      ? {
          sku: bill.sku,
          customerNo: verified.customerNo,
          title: `${BILL_RULES[type].label}, ${bill.period}`,
          total: bill.amount + bill.adminFee,
        }
      : null

  return (
    <>
      <CustomerNumberForm
        type={type}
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
      {bill && (
        <div className="flex flex-col gap-3">
          <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 text-[15px]">
            <dt className="text-ink-muted">Tagihan {bill.period}</dt>
            <dd className="text-right font-semibold text-ink">{formatRupiah(bill.amount)}</dd>
            <dt className="text-ink-muted">Biaya admin</dt>
            <dd className="text-right font-semibold text-ink">{formatRupiah(bill.adminFee)}</dd>
          </dl>
          {isMock && <MockNotice />}
        </div>
      )}
      <BuyFooter
        active={active}
        selection={selection}
        pendingHint="Cek tagihan dulu"
        buttonLabel="Bayar Tagihan"
      />
    </>
  )
}

export function BillPanel({ active, isMock }: { active: boolean; isMock: boolean }) {
  const [type, setType] = useState<(typeof BILL_TYPES)[number]>("pln-pascabayar")

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="widget-bill-type" className="text-sm font-semibold text-ink">
          Jenis tagihan
        </label>
        <div className="relative">
          <select
            id="widget-bill-type"
            value={type}
            onChange={(event) => setType(event.target.value as (typeof BILL_TYPES)[number])}
            className="h-12 w-full appearance-none rounded-xl border border-input bg-white pr-10 pl-3.5 text-base font-semibold text-ink hover:border-brand focus-visible:border-brand focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-brand/35"
          >
            {BILL_TYPES.map((billType) => (
              <option key={billType} value={billType}>
                {BILL_RULES[billType].label}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        </div>
      </div>
      {/* Remount per bill type so the number, its validation rule and any result start fresh. */}
      <BillInquiry key={type} type={type} active={active} isMock={isMock} />
    </div>
  )
}
