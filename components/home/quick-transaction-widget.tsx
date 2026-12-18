"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { WIDGET_ID } from "@/components/layout/buy-cta"
import type { WidgetTab } from "@/data/products"
import { BillPanel } from "./widget/bill-panel"
import { EwalletPanel } from "./widget/ewallet-panel"
import { PhoneProductPanel } from "./widget/phone-product-panel"
import { PlnPanel } from "./widget/pln-panel"

const TABS: { value: WidgetTab; label: string }[] = [
  { value: "pulsa", label: "Pulsa" },
  { value: "data", label: "Data" },
  { value: "pln", label: "PLN" },
  { value: "tagihan", label: "Tagihan" },
  { value: "ewallet", label: "E-Wallet" },
]

type Props = {
  defaultTab?: WidgetTab
  isMock: boolean
}

export function QuickTransactionWidget({ defaultTab = "pulsa", isMock }: Props) {
  const [tab, setTab] = useState<WidgetTab>(defaultTab)

  return (
    <section
      id={WIDGET_ID}
      aria-labelledby="widget-title"
      className="scroll-mt-20 rounded-card bg-white p-5 shadow-widget sm:p-6"
    >
      <h2 id="widget-title" className="sr-only">
        Beli atau bayar sekarang
      </h2>
      <Tabs value={tab} onValueChange={(value) => setTab(value as WidgetTab)} className="gap-0">
        <TabsList aria-label="Jenis transaksi" className="grid h-auto w-full grid-cols-5 gap-1 rounded-xl bg-canvas p-1">
          {TABS.map((item) => (
            <TabsTrigger
              key={item.value}
              value={item.value}
              className="h-11 rounded-lg px-1 text-[13px] font-semibold text-ink-muted hover:text-ink data-active:bg-white data-active:text-brand data-active:shadow-[0_1px_3px_rgb(19_35_63/0.12)] focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-brand/45 sm:text-sm"
            >
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {/* Panels stay mounted so a number typed in one tab survives a tab switch. */}
        {TABS.map((item) => (
          <TabsContent
            key={item.value}
            value={item.value}
            forceMount
            data-widget-active={tab === item.value ? "" : undefined}
            className="mt-5 duration-200 animate-in fade-in-0 data-[state=inactive]:hidden"
          >
            {item.value === "pulsa" && <PhoneProductPanel category="pulsa" active={tab === "pulsa"} />}
            {item.value === "data" && <PhoneProductPanel category="data" active={tab === "data"} />}
            {item.value === "pln" && <PlnPanel active={tab === "pln"} />}
            {item.value === "tagihan" && <BillPanel active={tab === "tagihan"} isMock={isMock} />}
            {item.value === "ewallet" && <EwalletPanel active={tab === "ewallet"} />}
          </TabsContent>
        ))}
      </Tabs>
    </section>
  )
}
