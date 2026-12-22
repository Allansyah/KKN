import { readLocalImage } from "@/lib/storage"

/** Foto dari penyimpanan lokal. Nama file acak 128 bit dan tidak pernah dibocorkan sebelum data terbit. */
export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const data = await readLocalImage((await params).key)
  if (!data) return new Response("Foto tidak ditemukan", { status: 404 })
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
  })
}
