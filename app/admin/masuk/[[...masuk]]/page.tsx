import type { Metadata } from "next"
import { SignIn } from "@clerk/nextjs"
import { Suspense } from "react"
import { AdminWordmark } from "@/components/admin/wordmark"
import { ADMIN_SIGN_IN } from "@/lib/admin/paths"

export const metadata: Metadata = { title: "Masuk" }

export default function Page() {
  return (
    <main id="konten" className="flex flex-1 flex-col items-center gap-6 bg-canvas px-4 py-10 sm:py-16">
      <AdminWordmark className="text-2xl" />
      <h1 className="sr-only">Masuk ke admin Toopay</h1>
      {/* Clerk draws the form after its script loads; the reserved height keeps the page from jumping. */}
      <div className="flex min-h-[420px] w-full justify-center">
        <Suspense fallback={<p className="text-[15px] text-ink-muted">Memuat formulir masuk</p>}>
          <SignIn routing="path" path={ADMIN_SIGN_IN} withSignUp={false} fallback={<p className="text-[15px] text-ink-muted">Memuat formulir masuk</p>} />
        </Suspense>
      </div>
    </main>
  )
}
