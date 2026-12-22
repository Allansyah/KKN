import { getCurrentUser } from "@/lib/auth"
import { can } from "@/lib/permissions"
import { loadBekal } from "@/features/survei/survei.service"

const tanpaCache = { headers: { "Cache-Control": "private, no-store" } }

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: "Sesi berakhir. Silakan masuk kembali." }, { status: 401 })
  if (!can(user, "umkm.create")) return Response.json({ error: "Tidak punya hak akses." }, { status: 403 })
  return Response.json(await loadBekal(user), tanpaCache)
}
