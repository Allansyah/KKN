export const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID")

const zona = { timeZone: "Asia/Jakarta" } as const
export const tanggal = (d: Date | string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", ...zona }).format(new Date(d))
export const tanggalJam = (d: Date | string) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", ...zona,
  }).format(new Date(d))

/** 0812..., +62 812..., 62812... menjadi 62812... */
export function normalizePhone(s: string): string {
  const d = s.replace(/[\s\-().+]/g, "")
  return d.startsWith("0") ? "62" + d.slice(1) : d
}

export function slugify(s: string): string {
  return s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "umkm"
}

/** crypto.randomUUID tidak tersedia di http non-localhost, jadi sediakan cadangan. */
export function uuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("")
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

export function waLink(phone: string, produk?: string, varian?: string | null): string {
  const detail = produk ? (varian ? `${produk} (pilihan: ${varian})` : produk) : ""
  const teks = detail
    ? `Halo, saya menemukan usaha Anda melalui Direktori UMKM Medokan Semampir. Saya tertarik dengan ${detail}.`
    : "Halo, saya menemukan usaha Anda melalui Direktori UMKM Medokan Semampir. Saya tertarik dengan produk yang tersedia."
  return `https://wa.me/${phone}?text=${encodeURIComponent(teks)}`
}

export type ItemPesanan = { varian?: string | null; jumlah: number }
export type Pesanan = {
  produk: string; items: ItemPesanan[]; satuan?: string | null; harga?: number | null; habis?: boolean
}

/**
 * Pesan WhatsApp dari jendela detail produk: produk, tiap varian beserta jumlahnya, total jumlah,
 * dan perkiraan total (bila harga dicantumkan). Item berjumlah 0 diabaikan.
 * "Perkiraan" karena harga akhir tetap dari penjual (ongkir, pilihan tertentu).
 */
export function waPesanan(phone: string, o: Pesanan): string {
  const sat = (n: number) => `${n}${o.satuan ? ` ${o.satuan}` : ""}`
  const items = o.items.filter((i) => i.jumlah > 0)
  const total = items.reduce((n, i) => n + i.jumlah, 0)
  const banyak = items.length > 1
  const baris = [
    "Halo, saya menemukan usaha Anda melalui Direktori UMKM Medokan Semampir.",
    o.habis ? "Saya ingin menanyakan stok untuk:" : "Saya ingin memesan:",
    `- Produk: ${o.produk}`,
    ...(banyak
      ? ["- Pesanan:", ...items.map((i) => `   • ${i.varian ?? o.produk}: ${sat(i.jumlah)}`), `- Total jumlah: ${sat(total)}`]
      : [items[0]?.varian ? `- Pilihan: ${items[0].varian}` : null, `- Jumlah: ${sat(total)}`]),
    o.harga != null && `- Perkiraan total: ${rupiah(o.harga * total)}${total > 1 ? ` (${total} x ${rupiah(o.harga)})` : ""}`,
    "",
    o.habis ? "Kapan kira-kira tersedia lagi?" : o.harga != null ? "Apakah masih tersedia?" : "Boleh info harga dan ketersediaannya?",
  ].filter((x) => typeof x === "string")
  return `https://wa.me/${phone}?text=${encodeURIComponent(baris.join("\n"))}`
}

export const wilayah = (rw?: string | null, rt?: string | null) =>
  [rt && `RT ${rt}`, rw && `RW ${rw}`].filter(Boolean).join(" / ")

/**
 * Tujuan setelah masuk: mode survei, atau halaman dashboard yang tadi dibuka (dari src/proxy.ts).
 * Hanya huruf, angka, dan tanda tertentu yang diizinkan, supaya tautan login tidak bisa mengarah ke situs lain.
 */
export const tujuanMasuk = (ke: unknown) =>
  typeof ke === "string" && (/^\/survei(\/isi\?id=[0-9a-f-]{36})?$/.test(ke) || /^\/admin(\/[\w-]+)*(\?[\w=&%.+-]*)?$/.test(ke))
    ? ke : "/admin/dashboard"
