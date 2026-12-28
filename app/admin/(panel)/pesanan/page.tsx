import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { AdminPage, RowsSkeleton } from "@/components/admin/admin-page"
import { OrderSearch } from "@/components/admin/order-search"
import { EmptyState, OrderTable } from "@/components/admin/order-table"
import { getOrderPage } from "@/lib/admin/data"
import { ADMIN_ORDERS } from "@/lib/admin/paths"
import { ORDER_STATUSES, STATUS_DISPLAY, type OrderStatus } from "@/lib/orders/status"

export const metadata: Metadata = { title: "Semua pesanan" }

type Props = Pick<PageProps<"/admin/pesanan">, "searchParams">

export default function Page({ searchParams }: PageProps<"/admin/pesanan">) {
  return (
    <AdminPage title="Semua pesanan">
      <OrderSearch />
      <Suspense fallback={<div className="mt-8"><RowsSkeleton label="Memuat pesanan" /></div>}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  )
}

function listHref(status: OrderStatus | undefined, page = 1) {
  const query = new URLSearchParams()
  if (status) query.set("status", status)
  if (page > 1) query.set("halaman", String(page))
  const text = query.toString()
  return text ? `${ADMIN_ORDERS}?${text}` : ADMIN_ORDERS
}

const single = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

const pagerClass = "inline-flex h-11 items-center rounded-xl border border-line-strong bg-white px-4 text-[15px] font-semibold text-ink hover:border-brand hover:text-brand"

async function Orders({ searchParams }: Props) {
  const params = await searchParams
  const { rows, status, page, pages, total } = await getOrderPage({ status: single(params.status), page: single(params.halaman) })
  const filters = [{ value: undefined, label: "Semua" }, ...ORDER_STATUSES.map((value) => ({ value, label: STATUS_DISPLAY[value].label }))]

  return (
    <section aria-labelledby="daftar-title" className="mt-8">
      <h2 id="daftar-title" className="text-lg font-bold text-ink">
        {status ? STATUS_DISPLAY[status].label : "Terbaru"} <span className="font-semibold text-ink-muted">({total})</span>
      </h2>
      <nav aria-label="Saring menurut status" className="mt-3">
        <ul className="flex flex-wrap gap-2">
          {filters.map(({ value, label }) => (
            <li key={label}>
              <Link
                href={listHref(value)}
                aria-current={value === status ? "true" : undefined}
                className="inline-flex h-11 items-center rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-ink transition-colors hover:border-brand/60 aria-[current=true]:border-brand aria-[current=true]:bg-brand-soft aria-[current=true]:font-bold aria-[current=true]:text-brand"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-4">
        {rows.length > 0 ? (
          <OrderTable rows={rows} label="Daftar pesanan" />
        ) : status ? (
          <EmptyState title={`Tidak ada pesanan berstatus "${STATUS_DISPLAY[status].label}"`}>Pilih status lain, atau pilih Semua untuk melihat seluruh pesanan.</EmptyState>
        ) : (
          <EmptyState title="Belum ada pesanan">Pesanan pembeli tampil di sini begitu dibuat.</EmptyState>
        )}
      </div>
      {pages > 1 && (
        <nav aria-label="Halaman daftar" className="mt-4 flex items-center gap-3">
          {page > 1 && (
            <Link href={listHref(status, page - 1)} className={pagerClass}>
              Lebih baru
            </Link>
          )}
          <p className="text-sm text-ink-muted">
            Halaman {page} dari {pages}
          </p>
          {page < pages && (
            <Link href={listHref(status, page + 1)} className={pagerClass}>
              Lebih lama
            </Link>
          )}
        </nav>
      )}
    </section>
  )
}
