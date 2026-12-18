import { isDevelopment } from "@/data/site"

export type LegalSection = { id: string; title: string; body: React.ReactNode }

/**
 * Shared layout for the legal templates. Every [ISI: ...] marker is content the owner must supply,
 * and the whole text needs review by a lawyer before launch (see README).
 */
export function LegalPage({ title, intro, sections }: { title: string; intro: React.ReactNode; sections: LegalSection[] }) {
  return (
    <div className="bg-canvas">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:px-8 lg:py-12">
        <nav aria-labelledby="daftar-isi-title" className="lg:sticky lg:top-24 lg:self-start">
          <p id="daftar-isi-title" className="text-sm font-semibold text-ink-muted">
            Daftar isi
          </p>
          <ol className="mt-2 flex flex-col text-[15px]">
            {sections.map((section, index) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="flex min-h-11 items-center gap-2 text-ink underline-offset-4 hover:text-brand hover:underline">
                  <span className="w-5 shrink-0 text-ink-muted tabular-nums">{index + 1}.</span>
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="rounded-card border border-line bg-white p-5 sm:p-8 lg:p-10">
          {isDevelopment && (
            <p className="mb-6 rounded-lg bg-pending-soft px-3 py-2 text-[13px] leading-snug font-medium text-pending">
              Draf template (pesan ini hanya tampil di development). Lengkapi setiap [ISI], lalu minta ahli hukum meninjau seluruh isi sebelum situs diluncurkan.
            </p>
          )}
          <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-3xl">{title}</h1>
          <p className="mt-2 text-sm text-ink-muted">Terakhir diperbarui: [ISI: tanggal]</p>
          <div className="mt-4 text-[15px] leading-relaxed text-ink sm:text-base">{intro}</div>

          {sections.map((section, index) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="mt-8 scroll-mt-24 border-t border-line pt-6">
              <h2 id={`${section.id}-title`} className="text-lg font-extrabold text-ink sm:text-xl">
                {index + 1}. {section.title}
              </h2>
              <div className="mt-3 flex flex-col gap-3 text-[15px] leading-relaxed text-ink sm:text-base [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
                {section.body}
              </div>
            </section>
          ))}
        </article>
      </div>
    </div>
  )
}

export function ContactBlock({ name, address, email, whatsapp }: { name: string; address: string; email: string; whatsapp: string | null }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
      <dt className="text-ink-muted">Perusahaan</dt>
      <dd>{name}</dd>
      <dt className="text-ink-muted">Alamat</dt>
      <dd>{address}</dd>
      <dt className="text-ink-muted">Email</dt>
      <dd>{email}</dd>
      <dt className="text-ink-muted">WhatsApp CS</dt>
      <dd>{whatsapp ?? "[NOMOR WHATSAPP CS]"}</dd>
    </dl>
  )
}
