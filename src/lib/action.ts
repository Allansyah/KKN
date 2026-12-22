import { ZodError } from "zod"
import { UserError } from "@/lib/errors"

export type Result = { ok: true } | { ok: false; error: string }

/** Bungkus server action: kesalahan yang aman ditampilkan jadi pesan, sisanya dicatat di server. */
export async function run(fn: () => Promise<unknown>): Promise<Result> {
  try {
    await fn()
    return { ok: true }
  } catch (e) {
    if (e instanceof UserError) return { ok: false, error: e.message }
    if (e instanceof ZodError) return { ok: false, error: e.issues[0]?.message ?? "Isian tidak valid." }
    if ((e as { code?: string }).code === "P2002") return { ok: false, error: "Data dengan nama atau email itu sudah ada." }
    console.error(e)
    return { ok: false, error: "Terjadi kesalahan di server. Coba lagi." }
  }
}
