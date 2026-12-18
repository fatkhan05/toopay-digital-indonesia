"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { WIDGET_ID } from "@/components/layout/buy-cta"
import type { WidgetTab } from "@/data/products"
import { PhoneProductPanel } from "./widget/phone-product-panel"
import { PREFILL_KEY, prefillTarget, type Prefill, type PrefillTarget, type WidgetTabConfig } from "./widget/tabs"

// Pulsa and Data share the panel in the initial bundle. The other panels are separate chunks, fetched
// when their tab is hovered, focused or chosen.
const loadPln = () => import("./widget/pln-panel")
const loadBill = () => import("./widget/bill-panel")
const loadEwallet = () => import("./widget/ewallet-panel")
const loadGame = () => import("./widget/game-panel")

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
const GamePanel = dynamic(() => loadGame().then((mod) => mod.GamePanel), { loading: PanelSkeleton })

const PRELOAD: Partial<Record<WidgetTab, () => Promise<unknown>>> = { pln: loadPln, tagihan: loadBill, ewallet: loadEwallet, game: loadGame }

function preload(tab: WidgetTab) {
  // A failed prefetch is harmless: the panel retries the import when it renders.
  PRELOAD[tab]?.().catch(() => undefined)
}

const GRID: Record<number, string> = {
  2: "grid-cols-2",
  5: "grid-cols-5",
  6: "grid-cols-3 sm:grid-cols-6",
}

/** "Beli lagi" leaves the product and number in sessionStorage for one visit, never in the URL. */
function takePrefill(tabs: WidgetTabConfig[]): PrefillTarget | null {
  try {
    const raw = window.sessionStorage.getItem(PREFILL_KEY)
    if (!raw) return null
    const target = prefillTarget(JSON.parse(raw) as Prefill)
    if (!target || !tabs.some((tab) => tab.value === target.tab)) return null
    window.sessionStorage.removeItem(PREFILL_KEY)
    return target
  } catch {
    return null
  }
}

type Props = {
  tabs: WidgetTabConfig[]
  isMock: boolean
  /** Visually hidden heading; product pages pass the product name. */
  title?: string
}

export function QuickTransactionWidget({ tabs, isMock, title = "Beli atau bayar sekarang" }: Props) {
  const first = tabs[0]?.value ?? "pulsa"
  const [chosen, setChosen] = useState<WidgetTab | null>(null)
  // A panel renders the first time its tab is chosen, then stays mounted (hidden) so a number typed
  // in one tab survives a switch.
  const [visited, setVisited] = useState<ReadonlySet<WidgetTab>>(() => new Set([first]))
  const [prefill, setPrefill] = useState<PrefillTarget | null>(null)
  const tab = chosen ?? prefill?.tab ?? first

  function selectTab(value: WidgetTab) {
    setChosen(value)
    setVisited((current) => (current.has(value) ? current : new Set(current).add(value)))
  }

  // sessionStorage exists only in the browser and the server-rendered form must hydrate unchanged, so the
  // prefill is read once after hydration. It is taken (read and removed) in the same step, which rules out
  // useSyncExternalStore: the snapshot would turn null again and remount the panel empty.
  useEffect(() => {
    const target = takePrefill(tabs)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of browser-only storage, see above
    if (target) setPrefill(target)
  }, [tabs])

  function panel(item: WidgetTabConfig) {
    const active = tab === item.value
    const own = prefill?.tab === item.value ? prefill : undefined
    // The key remounts a panel once a prefill arrives, so its fields start with the stored values.
    const key = own ? `prefill-${own.sku}` : item.value
    switch (item.value) {
      case "pulsa":
      case "data":
        return <PhoneProductPanel key={key} category={item.value} active={active} prefill={own} />
      case "pln":
        return <PlnPanel key={key} active={active} prefill={own} />
      case "tagihan":
        return <BillPanel key={key} active={active} isMock={isMock} billTypes={item.billTypes} prefill={own} />
      case "ewallet":
        return <EwalletPanel key={key} active={active} prefill={own} />
      case "game":
        return <GamePanel key={key} active={active} prefill={own} />
    }
  }

  const single = tabs.length === 1 ? tabs[0] : null

  return (
    <section id={WIDGET_ID} aria-labelledby="widget-title" className="scroll-mt-20 rounded-card bg-white p-5 shadow-widget sm:p-6">
      <h2 id="widget-title" className="sr-only">
        {title}
      </h2>
      {single ? (
        <div data-widget-active="">{panel(single)}</div>
      ) : (
        <Tabs value={tab} onValueChange={(value) => selectTab(value as WidgetTab)} className="gap-0">
          <TabsList
            aria-label="Jenis transaksi"
            className={`grid h-auto w-full gap-1 rounded-xl bg-canvas p-1 group-data-horizontal/tabs:h-auto ${GRID[tabs.length] ?? "grid-cols-5"}`}
          >
            {tabs.map((item) => (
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
          {tabs.map((item) => (
            <TabsContent
              key={item.value}
              value={item.value}
              forceMount
              data-widget-active={tab === item.value ? "" : undefined}
              className="mt-5 duration-200 animate-in fade-in-0 data-[state=inactive]:hidden"
            >
              {(visited.has(item.value) || prefill?.tab === item.value) && panel(item)}
            </TabsContent>
          ))}
        </Tabs>
      )}
    </section>
  )
}
