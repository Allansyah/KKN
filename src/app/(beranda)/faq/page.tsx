import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Mail, Phone } from "lucide-react"
import { DirectoryShell, getDirectoryContext } from "@/features/publik/components/directory/directory-shell"
import { FaqBrowser } from "@/features/faq/components/faq-browser"
import { getFaqSettings } from "@/features/faq/faq.schema"
import "./faq.css"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  title: "FAQ Cara Memesan",
  description: "Pertanyaan yang sering diajukan seputar cara memesan produk dan jasa UMKM Kelurahan Medokan Semampir.",
}

export default async function FaqPage() {
  const [context, faq] = await Promise.all([getDirectoryContext(), getFaqSettings()])
  const published = faq.items.filter((item) => item.isPublished)
  const { s } = context

  return (
    <DirectoryShell context={context}>
      <FaqBrowser title={faq.title} subtitle={faq.subtitle} items={published} />

      <section className="home-wrap faq-help-section">
        <aside className="faq-help-card">
          <div className="faq-help-copy">
            <h2>Masih butuh bantuan cara memesan?</h2>
            <p>
              Hubungi langsung pelaku UMKM melalui tombol WhatsApp pada produk yang dipilih, atau hubungi pengelola direktori bila mengalami kendala.
            </p>
          </div>
          <div className="faq-help-links">
            {s.contactPhone && (
              <a href={`tel:${s.contactPhone.replace(/[^\d+]/g, "")}`} className="faq-help-pill">
                <Phone size={15} aria-hidden="true" />
                <span>{s.contactPhone}</span>
              </a>
            )}
            {s.contactEmail && (
              <a href={`mailto:${s.contactEmail}`} className="faq-help-pill">
                <Mail size={15} aria-hidden="true" />
                <span>{s.contactEmail}</span>
              </a>
            )}
            <Link href="/tentang" className="faq-help-pill is-outline">
              <span>Tentang Direktori</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </section>
    </DirectoryShell>
  )
}
