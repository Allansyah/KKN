import { z } from "zod"
import { getCurrentUser } from "@/lib/auth"
import { loadSurvey } from "@/features/survei/survei.service"

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: "Sesi berakhir. Silakan masuk kembali." }, { status: 401 })
  const id = z.uuid().safeParse((await params).id)
  const isi = id.success ? await loadSurvey(user, id.data) : null
  if (!isi) return Response.json({ error: "Data ini tidak dapat Anda ubah." }, { status: 403 })
  return Response.json({ ...isi, user: { id: user.id, name: user.name } }, { headers: { "Cache-Control": "private, no-store" } })
}
