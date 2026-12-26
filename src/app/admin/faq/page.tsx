import { FaqManager } from "@/features/faq/components/faq-manager"
import { getFaqSettings } from "@/features/faq/faq.schema"
import { requireUser } from "@/lib/auth"

export default async function AdminFaqPage() {
  await requireUser("faq.manage")
  const faq = await getFaqSettings()
  return <FaqManager initial={faq} />
}
