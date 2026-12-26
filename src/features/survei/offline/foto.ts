import { uuid } from "@/lib/format"

/** Foto yang belum sampai ke server, disimpan di IndexedDB perangkat. Di formulir ditandai url "lokal:<kunci>". */
const AWALAN = "lokal:"
export const fotoLokal = (url: string) => url.startsWith(AWALAN)

function jalankan<T>(mode: IDBTransactionMode, kerja: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((ok, gagal) => {
    const buka = indexedDB.open("survei-umkm", 1)
    buka.onupgradeneeded = () => buka.result.createObjectStore("foto")
    buka.onerror = () => gagal(buka.error)
    buka.onsuccess = () => {
      const db = buka.result
      const tx = db.transaction("foto", mode)
      const r = kerja(tx.objectStore("foto"))
      tx.oncomplete = () => { db.close(); ok(r.result) }
      tx.onabort = tx.onerror = () => { db.close(); gagal(tx.error) }
    }
  })
}

export async function simpanFoto(isi: Blob): Promise<{ key: string; url: string }> {
  const key = uuid().replaceAll("-", "")
  await jalankan("readwrite", (s) => s.put(isi, key))
  return { key, url: AWALAN + key }
}
export const ambilFoto = (key: string) => jalankan<Blob | undefined>("readonly", (s) => s.get(key))
/** Hapus semua foto lokal (hanya bila tidak ada isian tertunda yang masih memakainya). */
export const hapusSemuaFoto = () => jalankan("readwrite", (s) => s.clear()).catch(() => {})
export const hapusFoto = (key: string) => jalankan("readwrite", (s) => s.delete(key)).catch(() => {})
