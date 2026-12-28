import Link from "next/link"
import { UserButton } from "@clerk/nextjs"
import { Suspense } from "react"
import { ADMIN_HOME } from "@/lib/admin/paths"
import { AdminNav } from "./admin-nav"
import { AdminWordmark } from "./wordmark"

export function AdminHeader() {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-4 sm:flex-nowrap sm:px-6 lg:px-8">
        <Link href={ADMIN_HOME} className="mr-auto inline-flex h-16 items-center rounded-lg sm:mr-0" aria-label="Toopay Admin, ke daftar yang perlu ditangani">
          <AdminWordmark />
        </Link>
        {/* The current page is only known at request time on /admin/pesanan/[orderId]. */}
        <div className="order-last w-full sm:order-none sm:mr-auto sm:w-auto">
          <Suspense fallback={<div className="h-12 sm:h-16" />}>
            <AdminNav />
          </Suspense>
        </div>
        {/* Holds its place while Clerk's script loads, so the header does not shift. */}
        <div className="flex size-11 items-center justify-center">
          <UserButton />
        </div>
      </div>
    </header>
  )
}
