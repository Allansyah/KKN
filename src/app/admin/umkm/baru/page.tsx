import { randomUUID } from "node:crypto"
import { redirect } from "next/navigation"
import { requireUser } from "@/lib/auth"

/**
 * Input di komputer: formulir satu halaman di dashboard. Datanya sama dengan mode survei di HP
 * (/survei/isi), hanya tampilannya yang berbeda.
 */
export default async function Page() {
  await requireUser("umkm.create")
  redirect(`/admin/umkm/${randomUUID()}/edit`)
}
