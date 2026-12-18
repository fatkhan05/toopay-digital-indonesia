"use client"

import { Suspense } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"
import { visiblePromos } from "@/data/promos"
import { helpLinks, productLinks, type NavLink } from "./nav-data"

const topLink =
  "relative inline-flex h-11 items-center rounded-lg px-3 text-[15px] font-medium text-ink transition-colors hover:text-brand focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-brand/45"
const triggerClass = "h-11 bg-transparent px-3 text-[15px] font-medium text-ink hover:bg-transparent hover:text-brand data-open:bg-transparent data-open:text-brand"

function MenuList({ links, columns = 1 }: { links: NavLink[]; columns?: 1 | 2 }) {
  return (
    <ul className={cn("grid gap-1 p-2", columns === 2 ? "w-[560px] grid-cols-2" : "w-[340px]")}>
      {links.map((link) => (
        <li key={link.href}>
          <NavigationMenuLink asChild>
            <Link href={link.href} className="flex-col items-start gap-0.5 rounded-xl px-3 py-2.5 hover:bg-brand-soft">
              <span className="text-sm font-semibold text-ink">{link.label}</span>
              {link.description && <span className="text-[13px] leading-snug text-ink-muted">{link.description}</span>}
            </Link>
          </NavigationMenuLink>
        </li>
      ))}
    </ul>
  )
}

const activeMark = "text-brand after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-brand"

function TopLinkView({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <NavigationMenuLink asChild active={active}>
      <Link href={href} aria-current={active ? "page" : undefined} className={cn(topLink, "flex-row hover:bg-transparent", active && activeMark)}>
        {label}
      </Link>
    </NavigationMenuLink>
  )
}

function ActiveTopLink({ href, label }: { href: string; label: string }) {
  return <TopLinkView href={href} label={label} active={usePathname() === href} />
}

/**
 * The active state needs the URL, which is unknown while a dynamic route (an order page) prerenders.
 * Suspense keeps the plain link in the static shell and adds the active state once the path is known.
 */
function TopLink({ href, label }: { href: string; label: string }) {
  return (
    <Suspense fallback={<TopLinkView href={href} label={label} active={false} />}>
      <ActiveTopLink href={href} label={label} />
    </Suspense>
  )
}

export function DesktopNav() {
  return (
    <NavigationMenu viewport={false} aria-label="Navigasi utama">
      <NavigationMenuList className="gap-0">
        <NavigationMenuItem>
          <TopLink href="/" label="Beranda" />
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger className={triggerClass}>Produk</NavigationMenuTrigger>
          <NavigationMenuContent>
            <MenuList links={productLinks} columns={2} />
          </NavigationMenuContent>
        </NavigationMenuItem>
        {visiblePromos.length > 0 && (
        <NavigationMenuItem>
          <NavigationMenuLink asChild>
            <Link href="/#promo" className={cn(topLink, "flex-row hover:bg-transparent")}>
              Promo
            </Link>
          </NavigationMenuLink>
        </NavigationMenuItem>
        )}
        <NavigationMenuItem>
          <NavigationMenuTrigger className={triggerClass}>Bantuan</NavigationMenuTrigger>
          <NavigationMenuContent>
            <MenuList links={helpLinks} />
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <TopLink href="/tentang-kami" label="Tentang Kami" />
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  )
}
