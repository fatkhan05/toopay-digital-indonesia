import { AdminHeader } from "@/components/admin/admin-header"

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AdminHeader />
      <main id="konten" className="flex-1 bg-canvas">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
          {children}
        </div>
      </main>
    </>
  )
}
