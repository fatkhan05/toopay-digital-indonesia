"use client"

import { useRef, useState } from "react"
import { ChevronDownIcon } from "lucide-react"
import { MockNotice } from "@/components/shared/mock-notice"
import { BILLER_FIELDS, BILL_RULES } from "@/lib/bill-rules"
import { BILLERS, BPJS_MAX_MONTHS, getBiller } from "@/lib/ppob/catalog"
import type { BillType } from "@/lib/ppob/types"
import { billTotal } from "@/lib/ppob/bill-calc"
import { BillBreakdown } from "./bill-breakdown"
import { BuyFooter } from "./buy-footer"
import { CustomerNumberForm } from "./customer-number-form"
import { InquiryResult } from "./inquiry-result"
import type { PrefillTarget } from "./tabs"
import type { WidgetSelection } from "./types"
import { useInquiry } from "./use-inquiry"

type PostpaidType = Exclude<BillType, "pln-prabayar">

const DEFAULT_TYPES: PostpaidType[] = ["pln-pascabayar", "bpjs", "pdam", "internet"]

const selectClass =
  "h-12 w-full appearance-none rounded-xl border border-input bg-white pr-10 pl-3.5 text-base font-semibold text-ink hover:border-brand focus-visible:border-brand focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-brand/35 aria-invalid:border-danger"

type SelectProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  children: React.ReactNode
  error?: string | null
  selectRef?: React.Ref<HTMLSelectElement>
}

function Select({ id, label, value, onChange, children, error, selectRef }: SelectProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <select
          ref={selectRef}
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={selectClass}
        >
          {children}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

function BillInquiry({ type, active, isMock, prefill }: { type: PostpaidType; active: boolean; isMock: boolean; prefill?: PrefillTarget }) {
  const inquiry = useInquiry(type)
  const billers = BILLERS[type]
  const billerField = BILLER_FIELDS[type]
  const [billerId, setBillerId] = useState(prefill?.billerId ?? "")
  const [months, setMonths] = useState(prefill?.months ?? 1)
  const [billerError, setBillerError] = useState<string | null>(null)
  // The number last sent to Cek, so a new month count can re-check it without another tap.
  const [checkedNo, setCheckedNo] = useState<string | null>(null)
  const billerSelect = useRef<HTMLSelectElement>(null)
  const monthsSelect = useRef<HTMLSelectElement>(null)

  const verified = inquiry.state.status === "success" ? inquiry.state.result : null
  const bill = verified?.bill
  const biller = getBiller(type, billerId)

  const selection: WidgetSelection | null =
    verified && bill
      ? {
          sku: bill.sku,
          customerNo: verified.customerNo,
          title: type === "bpjs" ? `${BILL_RULES.bpjs.label}, ${months} bulan` : `${biller?.name ?? BILL_RULES[type].label}, ${bill.period}`,
          total: billTotal(bill),
        }
      : null

  function resetResult() {
    if (inquiry.state.status !== "idle") inquiry.reset()
  }

  function submit(customerNo: string) {
    // A choice made before the panel hydrated shows in the <select> but never fired onChange, so Cek
    // uses what the visitor sees rather than the state.
    const shownBiller = billerSelect.current?.value ?? billerId
    const shownMonths = monthsSelect.current ? Number(monthsSelect.current.value) : months
    if (shownBiller !== billerId) setBillerId(shownBiller)
    if (shownMonths !== months) setMonths(shownMonths)

    if (billers && !getBiller(type, shownBiller)) {
      setBillerError(billerField?.required ?? "Pilih dulu.")
      billerSelect.current?.focus()
      return
    }
    setCheckedNo(customerNo)
    void inquiry.run(customerNo, { billerId: billers ? shownBiller : undefined, months: type === "bpjs" ? shownMonths : undefined })
  }

  return (
    <>
      {billers && billerField && (
        <Select
          selectRef={billerSelect}
          id={`widget-${type}-biller`}
          label={billerField.label}
          value={billerId}
          error={billerError}
          onChange={(value) => {
            setBillerId(value)
            setBillerError(null)
            resetResult()
          }}
        >
          <option value="" disabled>
            {billerField.placeholder}
          </option>
          {billers.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
      )}
      <CustomerNumberForm
        type={type}
        loading={inquiry.state.status === "loading"}
        onSubmit={submit}
        onEdit={() => {
          setCheckedNo(null)
          resetResult()
        }}
        defaultValue={prefill?.customerNo}
      />
      {type === "bpjs" && (
        <Select
          selectRef={monthsSelect}
          id="widget-bpjs-months"
          label="Bayar untuk berapa bulan"
          value={String(months)}
          onChange={(value) => {
            const next = Number(value)
            setMonths(next)
            if (checkedNo) void inquiry.run(checkedNo, { months: next })
          }}
        >
          {Array.from({ length: BPJS_MAX_MONTHS }, (_, index) => index + 1).map((count) => (
            <option key={count} value={count}>
              {count === 1 ? "1 bulan (bulan ini)" : `${count} bulan`}
            </option>
          ))}
        </Select>
      )}
      <InquiryResult state={inquiry.state} foundLabel={type === "bpjs" ? "Peserta ditemukan" : "Pelanggan ditemukan"} />
      {bill && (
        <div className="flex flex-col gap-3">
          <BillBreakdown bill={bill} />
          {isMock && <MockNotice />}
        </div>
      )}
      <BuyFooter active={active} selection={selection} pendingHint={billers && !biller ? (billerField?.required ?? "") : "Cek tagihan dulu"} buttonLabel="Bayar Tagihan" />
    </>
  )
}

type Props = { active: boolean; isMock: boolean; billTypes?: PostpaidType[]; prefill?: PrefillTarget }

export function BillPanel({ active, isMock, billTypes = DEFAULT_TYPES, prefill }: Props) {
  const initial = prefill?.billType && billTypes.includes(prefill.billType) ? prefill.billType : billTypes[0]
  const [type, setType] = useState<PostpaidType>(initial)

  return (
    <div className="flex flex-col gap-5">
      {billTypes.length > 1 && (
        <Select id="widget-bill-type" label="Jenis tagihan" value={type} onChange={(value) => setType(value as PostpaidType)}>
          {billTypes.map((billType) => (
            <option key={billType} value={billType}>
              {BILL_RULES[billType].label}
            </option>
          ))}
        </Select>
      )}
      {/* Remount per bill type so the number, its validation rule and any result start fresh. */}
      <BillInquiry key={type} type={type} active={active} isMock={isMock} prefill={prefill?.billType === type ? prefill : undefined} />
    </div>
  )
}
