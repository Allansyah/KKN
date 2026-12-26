import { imageUrl } from "@/lib/storage"

/** Gambar bawaan di public/beranda/, dipakai selama admin belum mengunggah sampul untuk kategori itu. */
const BAWAAN: Record<string, string> = {
  "kuliner-dan-makanan": "/beranda/kuliner.webp",
  minuman: "/beranda/minuman.webp",
  jasa: "/beranda/jasa.webp",
}

/** URL sampul kartu kategori di beranda: unggahan admin, lalu gambar bawaan, atau null (kartu memakai warna kategori). */
export function sampulKategori(k: { slug: string; coverKey: string | null }): string | null {
  return k.coverKey ? imageUrl(k.coverKey) : BAWAAN[k.slug] ?? null
}
