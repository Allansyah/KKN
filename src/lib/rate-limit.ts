/** Pembatas sederhana per proses. Percobaan login dibatasi lewat database (lihat lib/auth). */
const hits = new Map<string, { n: number; reset: number }>()

export function allow(key: string, max: number, windowMs: number): boolean {
  const now = Date.now()
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k)
  const h = hits.get(key)
  if (!h || h.reset < now) {
    hits.set(key, { n: 1, reset: now + windowMs })
    return true
  }
  return ++h.n <= max
}

/** Sudah melewati batas? Tidak menambah hitungan; pakai bersama `allow` yang dipanggil hanya saat gagal. */
export function blocked(key: string, max: number): boolean {
  const h = hits.get(key)
  return !!h && h.reset >= Date.now() && h.n >= max
}
