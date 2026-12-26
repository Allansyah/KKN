import { getCurrentUser } from "@/lib/auth"
import { can } from "@/lib/permissions"
import { allow } from "@/lib/rate-limit"
import { MAX_UPLOAD, saveImage } from "@/lib/storage"

const gagal = (error: string, status: number) => Response.json({ error }, { status })

export async function POST(req: Request) {
  const user = await getCurrentUser()
  if (!user) return gagal("Sesi berakhir. Silakan masuk kembali.", 401)
  if (
    !can(user, "umkm.create") &&
    !can(user, "umkm.editAll") &&
    !can(user, "umkm.verify") &&
    !can(user, "umkm.publish") &&
    !can(user, "settings.manage") &&
    !can(user, "category.manage")
  ) return gagal("Tidak punya hak akses.", 403)
  if (!allow(`foto:${user.id}`, 60, 5 * 60_000)) return gagal("Terlalu banyak unggahan. Tunggu beberapa menit.", 429)
  if (Number(req.headers.get("content-length") ?? 0) > MAX_UPLOAD + 10_000) return gagal("Ukuran foto maksimal 8 MB.", 413)
  const file = (await req.formData().catch(() => null))?.get("file")
  if (!(file instanceof File)) return gagal("File foto tidak ada.", 400)
  if (file.size > MAX_UPLOAD) return gagal("Ukuran foto maksimal 8 MB.", 413)
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return gagal("Foto harus JPG, PNG, atau WebP.", 400)
  let buf: Buffer
  try {
    buf = Buffer.from(await file.arrayBuffer())
    return Response.json(await saveImage(buf))
  } catch (e) {
    console.error("Unggah foto gagal", e)
    return gagal("Foto tidak dapat diproses. Pastikan file tidak rusak, lalu coba lagi.", 400)
  }
}
