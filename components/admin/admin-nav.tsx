"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ADMIN_HOME, ADMIN_ORDERS } from "@/lib/admin/paths"

const LINKS = [
  { href: ADMIN_HOME, label: "Perlu ditangani" },
  { href: ADMIN_ORDERS, label: "Semua pesanan" },
]

export function AdminNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Admin">
      <ul className="flex gap-6">
        {LINKS.map(({ href, label }) => {
          const current = href === ADMIN_HOME ? pathname === href : pathname.startsWith(href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className="inline-flex h-12 items-center border-b-3 border-transparent text-[15px] font-semibold text-ink-muted transition-colors hover:text-brand focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-brand/45 aria-[current=page]:border-brand aria-[current=page]:font-bold aria-[current=page]:text-ink sm:h-16"
              >
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
