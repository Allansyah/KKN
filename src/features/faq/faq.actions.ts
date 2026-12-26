"use server"

import { revalidatePath } from "next/cache"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { faqSettingsSchema, type FaqSettings } from "./faq.schema"

const segar = () => {
  revalidatePath("/faq")
  revalidatePath("/admin/faq")
  revalidatePath("/", "layout")
}

export async function saveFaqAction(input: FaqSettings): Promise<Result> {
  return run(async () => {
    const user = await authorize("faq.manage")
    const value = faqSettingsSchema.parse(input)
    await prisma.siteSetting.upsert({
      where: { key: "faq" },
      update: { value },
      create: { key: "faq", value },
    })
    await audit(user.id, "FAQ_UPDATE", "SiteSetting", "faq", {
      total: value.items.length,
      published: value.items.filter((item) => item.isPublished).length,
    })
    segar()
  })
}
