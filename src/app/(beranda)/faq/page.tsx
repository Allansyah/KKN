import type { Metadata } from "next"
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

  return (
    <DirectoryShell context={context}>
      <FaqBrowser title={faq.title} items={published} />
    </DirectoryShell>
  )
}
