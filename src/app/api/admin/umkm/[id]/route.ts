import { z } from "zod"
import { getCurrentUser } from "@/lib/auth"
import { ConflictError, UserError } from "@/lib/errors"
import { fotoJawaban, umkmSchema } from "@/features/umkm/umkm.schema"
import { saveUmkm } from "@/features/umkm/umkm.service"

const body = z.object({ values: umkmSchema, baseRevision: z.number().int().nullable(), clientKey: z.uuid() })

/** Simpan formulir survei. Idempoten: ID dibuat di perangkat, jadi kiriman ulang tidak menggandakan data. */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: "Sesi berakhir. Silakan masuk kembali." }, { status: 401 })
  const id = z.uuid().safeParse((await params).id)
  const data = body.safeParse(await req.json().catch(() => null))
  if (!id.success || !data.success) {
    return Response.json({ error: data.error?.issues[0]?.message ?? "Isian tidak valid." }, { status: 400 })
  }
  const { values, baseRevision, clientKey } = data.data
  // Foto yang masih di perangkat harus diunggah dulu; kuncinya tidak dikenal server.
  if ([...values.images, ...values.products.flatMap((p) => p.images), ...fotoJawaban(values.answers)].some((i) => i.url.startsWith("lokal:"))) {
    return Response.json({ error: "Masih ada foto yang belum terunggah." }, { status: 400 })
  }
  try {
    return Response.json(await saveUmkm(user, id.data, values, baseRevision, clientKey))
  } catch (e) {
    if (e instanceof ConflictError || (e as { code?: string }).code === "P2002") {
      return Response.json({ error: "Data sudah diubah dari perangkat atau pengguna lain." }, { status: 409 })
    }
    if (e instanceof UserError) return Response.json({ error: e.message }, { status: 403 })
    console.error(e)
    return Response.json({ error: "Server gagal menyimpan." }, { status: 500 })
  }
}
