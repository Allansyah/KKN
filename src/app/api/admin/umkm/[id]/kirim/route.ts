import { revalidatePath } from "next/cache"
import { z } from "zod"
import { getCurrentUser } from "@/lib/auth"
import { UserError } from "@/lib/errors"
import { prisma } from "@/lib/prisma"
import { submitUmkm } from "@/features/verifikasi/verifikasi.service"

/** Kirim untuk verifikasi. Dipakai antrean offline, jadi kiriman ulang setelah respons hilang dianggap berhasil. */
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: "Sesi berakhir. Silakan masuk kembali." }, { status: 401 })
  const id = z.uuid().safeParse((await params).id)
  if (!id.success) return Response.json({ error: "ID tidak valid." }, { status: 400 })
  try {
    const sudah = await prisma.umkm.findFirst({
      where: { id: id.data, enumeratorId: user.id, verificationStatus: "PENDING", deletedAt: null },
      select: { submittedAt: true },
    })
    if (sudah) return Response.json({ ok: true, submittedAt: sudah.submittedAt })
    const { submittedAt } = await submitUmkm(user, id.data)
    revalidatePath("/", "layout")
    return Response.json({ ok: true, submittedAt })
  } catch (e) {
    if (e instanceof UserError) return Response.json({ error: e.message }, { status: 403 })
    console.error(e)
    return Response.json({ error: "Server gagal memproses." }, { status: 500 })
  }
}
