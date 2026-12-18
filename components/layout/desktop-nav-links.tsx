"use client"

import { Suspense, type ComponentProps } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"
import { topLink } from "./nav-data"

// The only client code in the desktop nav: the active marker and closing a dropdown after navigating.


const activeMark = "text-brand after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-brand"

function TopLinkView({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={cn(topLink, active && activeMark)}>
      {label}
    </Link>
  )
}

function ActiveTopLink({ href, label }: { href: string; label: string }) {
  return <TopLinkView href={href} label={label} active={usePathname() === href} />
}

/**
 * The active state needs the URL, which is unknown while a dynamic route (an order page) prerenders.
 * Suspense keeps the plain link in the static shell and adds the active state once the path is known.
 */
export function TopLink({ href, label }: { href: string; label: string }) {
  return (
    <Suspense fallback={<TopLinkView href={href} label={label} active={false} />}>
      <ActiveTopLink href={href} label={label} />
    </Suspense>
  )
}

/** Client-side navigation keeps the header mounted, so the open popover has to be closed by hand. */
export function PopoverLink({ onClick, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      onClick={(event) => {
        onClick?.(event)
        event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover()
      }}
    />
  )
}
