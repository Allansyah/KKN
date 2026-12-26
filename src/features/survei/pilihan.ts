import type { Prisma } from "@prisma/client"

/**
 * Pilihan lama yang dihapus atau diganti namanya padahal sudah dipakai di jawaban.
 * Jawaban lama hanya sah bila pilihannya masih ada, jadi pilihan ini tidak boleh hilang.
 */
export function pilihanTerpakai(lama: string[], baru: string[], jawaban: Prisma.JsonValue[]): string[] {
  return lama.filter((o) => !baru.includes(o) && jawaban.some((j) => (Array.isArray(j) ? j.includes(o) : j === o)))
}
