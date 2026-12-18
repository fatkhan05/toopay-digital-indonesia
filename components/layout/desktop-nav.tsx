import type { CSSProperties } from "react"
import Link from "next/link"
import { ChevronDownIcon } from "lucide-react"
import { cn } from "cn"
import { visiblePromos } from "@/data/promos"
import { PopoverLink, TopLink } from "./desktop-nav-links"
import { helpLinks, productLinks, topLink, type NavLink } from "./nav-data"

// Dropdowns use the native Popover API: the browser handles opening, Escape, clicks outside, returning focus
// to the button and aria-expanded, so nothing here hydrates on phones where the nav is hidden.

function NavDropdown({ id, label, links, columns = 1 }: { id: string; label: string; links: NavLink[]; columns?: 1 | 2 }) {
  const anchor = `--${id}`
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        style={{ anchorName: anchor } as CSSProperties}
        className={cn(topLink, "gap-1 [&:has(+:popover-open)]:text-brand [&:has(+:popover-open)_svg]:rotate-180")}
      >
        {label}
        <ChevronDownIcon aria-hidden="true" className="size-3.5 transition-transform motion-reduce:transition-none" />
      </button>
      <div id={id} popover="auto" style={{ positionAnchor: anchor } as CSSProperties} className="nav-popover rounded-xl border border-line bg-white p-1 shadow-md">
        <ul className={cn("grid gap-1 p-1", columns === 2 ? "w-[560px] grid-cols-2" : "w-[340px]")}>
          {links.map((link) => (
            <li key={link.href}>
              <PopoverLink
                href={link.href}
                className="flex flex-col items-start gap-0.5 rounded-xl px-3 py-2.5 hover:bg-brand-soft focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-brand/45"
              >
                <span className="text-sm font-semibold text-ink">{link.label}</span>
                {link.description && <span className="text-[13px] leading-snug text-ink-muted">{link.description}</span>}
              </PopoverLink>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

export function DesktopNav() {
  return (
    <nav aria-label="Navigasi utama">
      <ul className="flex items-center">
        <li>
          <TopLink href="/" label="Beranda" />
        </li>
        <li>
          <NavDropdown id="nav-produk" label="Produk" links={productLinks} columns={2} />
        </li>
        {visiblePromos.length > 0 && (
          <li>
            <Link href="/#promo" className={topLink}>
              Promo
            </Link>
          </li>
        )}
        <li>
          <NavDropdown id="nav-bantuan" label="Bantuan" links={helpLinks} />
        </li>
        <li>
          <TopLink href="/tentang-kami" label="Tentang Kami" />
        </li>
      </ul>
    </nav>
  )
}
