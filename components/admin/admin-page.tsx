import { Skeleton } from "@/components/ui/skeleton"

export function AdminPage({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <>
      <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-3xl">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-muted">{description}</p>}
      <div className="mt-6">{children}</div>
    </>
  )
}

export function RowsSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <p className="sr-only" role="status">
        {label}
      </p>
      {Array.from({ length: 3 }, (_, index) => (
        <Skeleton key={index} className="h-24 rounded-card" />
      ))}
    </div>
  )
}
