import Link from "next/link"
import { cn } from "cn"
import { buttonVariants } from "@/components/ui/button"

export function NotFoundMessage() {
  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col items-start px-4 py-16 sm:px-6 sm:py-24">
      <p className="text-sm font-semibold text-ink-muted">Error 404</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Halaman tidak ditemukan</h1>
      <p className="mt-3 text-base leading-relaxed text-ink-muted">Alamatnya mungkin salah ketik atau halamannya sudah dipindah.</p>
      <Link href="/" className={cn(buttonVariants({ size: "lg" }), "mt-8")}>
        Kembali ke beranda
      </Link>
    </section>
  )
}
