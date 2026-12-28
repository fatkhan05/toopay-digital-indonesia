import type { Metadata } from "next"
import { SignOutButton } from "@clerk/nextjs"
import { AdminWordmark } from "@/components/admin/wordmark"
import { Button } from "@/components/ui/button"
import { ADMIN_SIGN_IN } from "@/lib/admin/paths"

export const metadata: Metadata = { title: "Akses ditolak" }

export default function Page() {
  return (
    <main id="konten" className="mx-auto w-full max-w-xl flex-1 px-4 py-10 sm:py-16">
      <AdminWordmark />
      <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Akun ini bukan admin</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
        Anda sudah masuk, tetapi email akun ini tidak ada di daftar admin. Minta pengelola menambahkannya, atau masuk dengan akun lain.
      </p>
      <SignOutButton redirectUrl={ADMIN_SIGN_IN}>
        <Button className="mt-6">Masuk dengan akun lain</Button>
      </SignOutButton>
    </main>
  )
}
