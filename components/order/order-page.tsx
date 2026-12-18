import { Skeleton } from "@/components/ui/skeleton"

/** Static frame of the checkout, payment and status pages. The order itself streams in below. */
export function OrderPageFrame({ title, description, children }: { title?: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="bg-canvas">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        {title && (
          <div className="mb-6 lg:mb-8">
            <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-3xl">{title}</h1>
            {description && <p className="mt-2 max-w-2xl text-[15px] text-ink-muted sm:text-base">{description}</p>}
          </div>
        )}
        {children}
      </div>
    </div>
  )
}

export function OrderSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6" aria-busy="true">
      <p className="sr-only" role="status">
        Memuat pesanan
      </p>
      <div className="flex flex-col gap-4">
        <div className="rounded-card border border-line bg-white p-6">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-4 h-6 w-2/3" />
          <Skeleton className="mt-3 h-4 w-1/2" />
          <Skeleton className="mt-2 h-4 w-1/3" />
        </div>
        <div className="rounded-card border border-line bg-white p-6">
          <Skeleton className="h-5 w-40" />
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-12 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
      <div className="rounded-card border border-line bg-white p-6">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="mt-5 h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-full" />
        <Skeleton className="mt-6 h-8 w-1/2" />
        <Skeleton className="mt-6 h-13 w-full rounded-full" />
      </div>
    </div>
  )
}
