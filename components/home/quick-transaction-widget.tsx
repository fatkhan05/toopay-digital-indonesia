"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { WIDGET_ID } from "@/components/layout/buy-cta"
import type { WidgetTab } from "@/data/products"
import { PhoneProductPanel } from "./widget/phone-product-panel"

// Pulsa and Data share the panel in the initial bundle. The other panels are separate chunks, fetched
// when their tab is hovered, focused or chosen.
const loadPln = () => import("./widget/pln-panel")
const loadBill = () => import("./widget/bill-panel")
const loadEwallet = () => import("./widget/ewallet-panel")

function PanelSkeleton() {
  return (
    <div role="status" aria-label="Memuat formulir" className="flex flex-col gap-3">
      <Skeleton className="h-5 w-40 bg-canvas" />
      <Skeleton className="h-11 rounded-xl bg-canvas" />
      <Skeleton className="h-24 rounded-xl bg-canvas" />
    </div>
  )
}

const PlnPanel = dynamic(() => loadPln().then((mod) => mod.PlnPanel), { loading: PanelSkeleton })
const BillPanel = dynamic(() => loadBill().then((mod) => mod.BillPanel), { loading: PanelSkeleton })
const EwalletPanel = dynamic(() => loadEwallet().then((mod) => mod.EwalletPanel), { loading: PanelSkeleton })

const PRELOAD: Partial<Record<WidgetTab, () => Promise<unknown>>> = { pln: loadPln, tagihan: loadBill, ewallet: loadEwallet }

function preload(tab: WidgetTab) {
  // A failed prefetch is harmless: the panel retries the import when it renders.
  PRELOAD[tab]?.().catch(() => undefined)
}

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
  // A panel renders the first time its tab is chosen, then stays mounted (hidden) so a number typed
  // in one tab survives a switch.
  const [visited, setVisited] = useState<ReadonlySet<WidgetTab>>(() => new Set([defaultTab]))

  function selectTab(value: WidgetTab) {
    setTab(value)
    setVisited((current) => (current.has(value) ? current : new Set(current).add(value)))
  }

  return (
    <section
      id={WIDGET_ID}
      aria-labelledby="widget-title"
      className="scroll-mt-20 rounded-card bg-white p-5 shadow-widget sm:p-6"
    >
      <h2 id="widget-title" className="sr-only">
        Beli atau bayar sekarang
      </h2>
      <Tabs value={tab} onValueChange={(value) => selectTab(value as WidgetTab)} className="gap-0">
        <TabsList aria-label="Jenis transaksi" className="grid h-auto w-full grid-cols-5 gap-1 rounded-xl bg-canvas p-1 group-data-horizontal/tabs:h-auto">
          {TABS.map((item) => (
            <TabsTrigger
              key={item.value}
              value={item.value}
              onPointerEnter={() => preload(item.value)}
              onFocus={() => preload(item.value)}
              className="h-11 rounded-lg px-1 text-[13px] font-semibold text-ink-muted hover:text-ink data-active:bg-white data-active:text-brand data-active:shadow-[0_1px_3px_rgb(19_35_63/0.12)] focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-brand/45 sm:text-sm"
            >
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {/* Every tabpanel exists (aria-controls stays valid); its form renders only once visited. */}
        {TABS.map((item) => (
          <TabsContent
            key={item.value}
            value={item.value}
            forceMount
            data-widget-active={tab === item.value ? "" : undefined}
            className="mt-5 duration-200 animate-in fade-in-0 data-[state=inactive]:hidden"
          >
            {item.value === "pulsa" && visited.has("pulsa") && <PhoneProductPanel category="pulsa" active={tab === "pulsa"} />}
            {item.value === "data" && visited.has("data") && <PhoneProductPanel category="data" active={tab === "data"} />}
            {item.value === "pln" && visited.has("pln") && <PlnPanel active={tab === "pln"} />}
            {item.value === "tagihan" && visited.has("tagihan") && <BillPanel active={tab === "tagihan"} isMock={isMock} />}
            {item.value === "ewallet" && visited.has("ewallet") && <EwalletPanel active={tab === "ewallet"} />}
          </TabsContent>
        ))}
      </Tabs>
    </section>
  )
}
