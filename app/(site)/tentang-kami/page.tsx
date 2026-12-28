import type { Metadata } from "next"
import { LegalPage, type LegalSection } from "@/components/legal/legal-page"
import { SiteContact } from "@/components/legal/site-contact"
import { services } from "@/data/products"
import { site } from "@/data/site"
import { noIndex } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Tentang Kami",
  // Template: stays out of search results until the company profile is filled in.
  robots: noIndex,
}

const sections: LegalSection[] = [
  {
    id: "siapa",
    title: "Siapa kami",
    body: <p>[ISI: cerita singkat {site.name}: kapan mulai, untuk siapa, dan kenapa. Tanpa angka pengguna atau klaim yang belum bisa dibuktikan.]</p>,
  },
  {
    id: "layanan",
    title: "Layanan",
    body: (
      <ul>
        {services.map((service) => (
          <li key={service.slug}>{service.name}</li>
        ))}
      </ul>
    ),
  },
  {
    id: "badan-usaha",
    title: "Badan usaha",
    body: (
      <>
        <p>
          {site.name} dioperasikan oleh {site.legalName}.
        </p>
        <p>[ISI: legalitas yang benar-benar dimiliki, misalnya NIB atau pendaftaran PSE beserta tautan verifikasinya. Hapus kalimat ini jika belum ada.]</p>
      </>
    ),
  },
  {
    id: "kontak",
    title: "Kontak",
    body: <SiteContact />,
  },
]

export default function Page() {
  return <LegalPage title={`Tentang ${site.name}`} intro={<p>{site.tagline}.</p>} sections={sections} />
}
