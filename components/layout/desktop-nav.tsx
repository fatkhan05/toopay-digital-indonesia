"use client"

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
import { activePromos } from "@/data/promos"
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

export function DesktopNav() {
  const pathname = usePathname()
  const isHome = pathname === "/"

  return (
    <NavigationMenu viewport={false} aria-label="Navigasi utama">
      <NavigationMenuList className="gap-0">
        <NavigationMenuItem>
          <NavigationMenuLink asChild active={isHome}>
            <Link
              href="/"
              aria-current={isHome ? "page" : undefined}
              className={cn(topLink, "flex-row hover:bg-transparent", isHome && "text-brand after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-brand")}
            >
              Beranda
            </Link>
          </NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger className={triggerClass}>Produk</NavigationMenuTrigger>
          <NavigationMenuContent>
            <MenuList links={productLinks} columns={2} />
          </NavigationMenuContent>
        </NavigationMenuItem>
        {activePromos.length > 0 && (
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
          <NavigationMenuLink asChild active={pathname === "/tentang-kami"}>
            <Link href="/tentang-kami" className={cn(topLink, "flex-row hover:bg-transparent")}>
              Tentang Kami
            </Link>
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  )
}
