import Link from "next/link"
import { site } from "@/data/site"
import { BuyCta } from "./buy-cta"
import { DesktopNav } from "./desktop-nav"
import { HeaderSearch } from "./header-search"
import { HeaderShell } from "./header-shell"
import { Logo } from "./logo"
import { MobileNav } from "./mobile-nav"

// TODO(auth): routes /masuk and /daftar do not exist yet. Build them before setting site.authEnabled.
function AuthLinks() {
  return (
    <div className="hidden items-center gap-2 xl:flex">
      <Link href="/masuk" className="inline-flex h-11 items-center px-2 text-[15px] font-semibold text-ink hover:text-brand">
        Masuk
      </Link>
      <Link href="/daftar" className="inline-flex h-11 items-center rounded-xl border border-line-strong px-4 text-[15px] font-semibold text-ink hover:border-brand hover:text-brand">
        Daftar
      </Link>
    </div>
  )
}

export function SiteHeader() {
  return (
    <HeaderShell>
      <Logo className="mr-auto xl:mr-2" />
      <div className="hidden xl:block">
        <DesktopNav />
      </div>
      <HeaderSearch className="ml-auto hidden w-60 xl:block 2xl:w-72" />
      <Link
        href="/cek-status"
        className="hidden h-11 items-center rounded-lg px-1 text-[15px] font-semibold whitespace-nowrap text-brand underline-offset-4 hover:underline md:inline-flex"
      >
        Cek Status Transaksi
      </Link>
      {site.authEnabled && <AuthLinks />}
      <BuyCta className="hidden sm:inline-flex" />
      <div className="xl:hidden">
        <MobileNav />
      </div>
    </HeaderShell>
  )
}
