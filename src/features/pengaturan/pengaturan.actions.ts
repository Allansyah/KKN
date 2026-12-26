"use server"

import { revalidatePath } from "next/cache"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { getSettings, settingsSchema, type Settings } from "@/features/pengaturan/pengaturan.schema"
import { cleanupImages } from "@/features/umkm/umkm.service"

const segar = () => revalidatePath("/", "layout")

export async function saveSettings(input: Settings): Promise<Result> {
  return run(async () => {
    const user = await authorize("settings.manage")
    const lama = await getSettings()
    const value = settingsSchema.parse(input)
    await prisma.siteSetting.upsert({ where: { key: "site" }, update: { value }, create: { key: "site", value } })
    const bekas: string[] = []
    if (lama.aboutPhotoKey && lama.aboutPhotoKey !== value.aboutPhotoKey) bekas.push(lama.aboutPhotoKey)
    if (lama.heroPhotoKey && lama.heroPhotoKey !== value.heroPhotoKey) bekas.push(lama.heroPhotoKey)
    if (bekas.length) await cleanupImages(bekas)
    await audit(user.id, "SETTINGS_UPDATE", "SiteSetting", "site")
    segar()
  })
}

export async function refreshMapCache(): Promise<Result> {
  return run(async () => {
    const user = await authorize("settings.manage")
    await audit(user.id, "MAP_CACHE_REFRESH", "SiteSetting", "peta")
    revalidatePath("/peta")
    segar()
  })
}

export async function revokeAllSessions(): Promise<Result> {
  return run(async () => {
    const user = await authorize("settings.manage")
    const updated = await prisma.user.updateMany({
      where: { id: { not: user.id } },
      data: { sessionVersion: { increment: 1 } },
    })
    await audit(user.id, "SESSION_REVOKE_ALL", "User", null, { diputus: updated.count })
    segar()
  })
}
