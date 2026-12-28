import { AdminWordmark } from "./wordmark"

const STEPS = [
  "Buat aplikasi di dashboard.clerk.com, lalu buka menu API keys.",
  "Isi NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY dan CLERK_SECRET_KEY di .env.local.",
  "Isi ADMIN_EMAILS dengan email yang boleh masuk. Pisahkan dengan koma kalau lebih dari satu.",
  "Muat ulang halaman ini.",
]

/** Development only: proxy.ts answers 404 in production while the keys are missing. */
export function SetupNotice() {
  return (
    <main id="konten" className="mx-auto w-full max-w-xl flex-1 px-4 py-10 sm:py-16">
      <AdminWordmark />
      <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Login admin belum diatur</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">Kunci Clerk belum terbaca, jadi halaman admin tertutup untuk semua orang.</p>
      <ol className="mt-6 flex list-decimal flex-col gap-3 pl-5 text-[15px] leading-relaxed text-ink marker:font-bold">
        {STEPS.map((step) => (
          <li key={step} className="break-words">
            {step}
          </li>
        ))}
      </ol>
    </main>
  )
}
