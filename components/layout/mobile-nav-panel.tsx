"use client"

import type { RefObject } from "react"
import Link from "next/link"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { visiblePromos } from "@/data/promos"
import { BuyCta } from "./buy-cta"
import { HeaderSearch } from "./header-search"
import { helpLinks, productLinks, type NavLink } from "./nav-data"

function LinkGroup({ title, links, onNavigate }: { title: string; links: NavLink[]; onNavigate: () => void }) {
  return (
    <div>
      <p className="px-3 pb-1 text-[13px] font-semibold text-ink-muted">{title}</p>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              onClick={onNavigate}
              className="flex min-h-11 items-center rounded-xl px-3 text-[15px] font-medium text-ink hover:bg-brand-soft active:bg-brand-soft"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The menu button lives outside the sheet, so focus is sent back to it by hand. */
  returnFocusTo: RefObject<HTMLButtonElement | null>
}

// Loaded on the first tap of the menu button (see mobile-nav.tsx), so the dialog code stays out of the initial bundle.
export function MobileNavPanel({ open, onOpenChange, returnFocusTo }: Props) {
  const close = () => onOpenChange(false)

  const mainLinks: NavLink[] = [
    { href: "/", label: "Beranda" },
    ...(visiblePromos.length > 0 ? [{ href: "/#promo", label: "Promo" }] : []),
    { href: "/tentang-kami", label: "Tentang Kami" },
  ]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-[88vw] max-w-sm gap-0 overflow-y-auto bg-white p-0"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          returnFocusTo.current?.focus()
        }}
      >
        <SheetHeader className="border-b border-line px-4 py-4">
          <SheetTitle className="text-lg font-extrabold text-ink">Menu</SheetTitle>
          <SheetDescription className="sr-only">Navigasi, pencarian layanan, dan bantuan</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-5 px-2 py-4">
          <HeaderSearch className="px-2" onNavigate={close} />
          <LinkGroup title="Menu" links={mainLinks} onNavigate={close} />
          <LinkGroup title="Produk" links={productLinks} onNavigate={close} />
          <LinkGroup title="Bantuan" links={helpLinks} onNavigate={close} />
        </div>
        <div className="sticky bottom-0 mt-auto border-t border-line bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <BuyCta className="w-full" onNavigate={close} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
