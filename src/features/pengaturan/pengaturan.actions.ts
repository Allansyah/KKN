"use server"

import { revalidatePath } from "next/cache"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { settingsSchema, type Settings } from "@/features/pengaturan/pengaturan.schema"

const segar = () => revalidatePath("/", "layout")

export async function saveSettings(input: Settings): Promise<Result> {
  return run(async () => {
    const user = await authorize("settings.manage")
    const value = settingsSchema.parse(input)
    await prisma.siteSetting.upsert({ where: { key: "site" }, update: { value }, create: { key: "site", value } })
    await audit(user.id, "SETTINGS_UPDATE", "SiteSetting", "site")
    segar()
  })
}
