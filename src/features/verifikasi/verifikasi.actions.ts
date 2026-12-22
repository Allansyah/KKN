"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { hideUmkm, publishUmkm, reviewUmkm, type reviewSchema } from "@/features/verifikasi/verifikasi.service"

const uid = z.uuid("ID tidak valid")
const segar = () => revalidatePath("/", "layout")

export async function reviewAction(id: string, input: z.infer<typeof reviewSchema>): Promise<Result> {
  return run(async () => { await reviewUmkm(await authorize("umkm.verify"), uid.parse(id), input); segar() })
}
export async function publishAction(id: string, criteria: string[]): Promise<Result> {
  return run(async () => {
    await publishUmkm(await authorize("umkm.publish"), uid.parse(id), z.array(z.string()).parse(criteria)); segar()
  })
}
export async function hideAction(id: string, notes: string): Promise<Result> {
  return run(async () => { await hideUmkm(await authorize("umkm.publish"), uid.parse(id), z.string().parse(notes)); segar() })
}

export async function featureAction(id: string, isFeatured: boolean): Promise<Result> {
  return run(async () => {
    const user = await authorize("umkm.publish")
    const u = await prisma.umkm.update({ where: { id: uid.parse(id) }, data: { isFeatured: z.boolean().parse(isFeatured) } })
    await audit(user.id, "FEATURE", "Umkm", id, { name: u.businessName, isFeatured })
    segar()
  })
}
