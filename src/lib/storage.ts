import { createHash, randomBytes } from "crypto"
import { mkdir, readFile, unlink, writeFile } from "fs/promises"
import path from "path"
import sharp from "sharp"

/**
 * Penyimpanan foto. Memakai Cloudinary bila CLOUDINARY_* terisi, selain itu folder uploads/
 * (di luar public/, disajikan lewat /api/foto). Database hanya menyimpan URL dan kunci file.
 */
const DIR = path.join(process.cwd(), "uploads")
const FOLDER = "umkm-medokan-semampir"
export const MAX_UPLOAD = 8 * 1024 * 1024

function cloud() {
  const { CLOUDINARY_CLOUD_NAME: name, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env
  return name && key && secret ? { name, key, secret } : null
}

export function imageUrl(key: string): string {
  const c = cloud()
  return c ? `https://res.cloudinary.com/${c.name}/image/upload/${FOLDER}/${key}.webp` : `/api/foto/${key}`
}

async function callCloud(c: NonNullable<ReturnType<typeof cloud>>, op: string, params: Record<string, string>, file?: Buffer) {
  const signed: Record<string, string> = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) }
  const base = Object.keys(signed).sort().map((k) => `${k}=${signed[k]}`).join("&")
  const form = new FormData()
  for (const [k, v] of Object.entries(signed)) form.set(k, v)
  form.set("api_key", c.key)
  form.set("signature", createHash("sha1").update(base + c.secret).digest("hex"))
  if (file) form.set("file", new Blob([new Uint8Array(file)], { type: "image/webp" }))
  const res = await fetch(`https://api.cloudinary.com/v1_1/${c.name}/image/${op}`, { method: "POST", body: form })
  if (!res.ok) throw new Error(`Cloudinary ${op} gagal (${res.status})`)
}

/** Gambar selalu dikodekan ulang: memastikan isinya benar gambar dan membuang EXIF (termasuk GPS rumah pemilik). */
export async function saveImage(input: Buffer): Promise<{ key: string; url: string }> {
  const webp = await sharp(input, { limitInputPixels: 50_000_000 })
    .rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer()
  const key = randomBytes(16).toString("hex")
  const c = cloud()
  if (c) await callCloud(c, "upload", { public_id: `${FOLDER}/${key}` }, webp)
  else {
    await mkdir(DIR, { recursive: true })
    await writeFile(path.join(DIR, `${key}.webp`), webp)
  }
  return { key, url: imageUrl(key) }
}

export async function readLocalImage(key: string): Promise<Buffer | null> {
  if (!/^[a-f0-9]{32}$/.test(key)) return null
  return readFile(path.join(DIR, `${key}.webp`)).catch(() => null)
}

export async function deleteImage(key: string): Promise<void> {
  const c = cloud()
  if (c) await callCloud(c, "destroy", { public_id: `${FOLDER}/${key}` })
  else await unlink(path.join(DIR, `${key}.webp`)).catch(() => {})
}
