import { ambilFoto, fotoLokal, hapusFoto } from "@/features/survei/offline/foto"
import { EMPTY_UMKM, fotoJawaban, umkmSchema, type AnswerValue, type UmkmForm } from "@/features/umkm/umkm.schema"

export type LocalDraft = {
  values: UmkmForm; baseRevision: number; clientKey: string; at: number
  /** Petugas sudah menekan Kirim verifikasi saat offline. */
  submit?: boolean
  /** Isian sudah diterima server, tinggal pengiriman verifikasinya. */
  saved?: boolean
}
export const draftPrefix = (userId: string) => `umkm-draft:${userId}:`

export function readDraft(userId: string, id: string): LocalDraft | null {
  try {
    const d = JSON.parse(localStorage.getItem(draftPrefix(userId) + id) ?? "null")
    // Draft dari versi sebelumnya belum punya isian baru (skala, jawaban survei): lengkapi dengan nilai kosong.
    return d?.values ? { ...d, values: { ...EMPTY_UMKM, ...d.values } } : null
  } catch { return null }
}
export const writeDraft = (userId: string, id: string, d: LocalDraft) => localStorage.setItem(draftPrefix(userId) + id, JSON.stringify(d))

export function listDrafts(userId: string): { id: string; draft: LocalDraft }[] {
  try {
    const p = draftPrefix(userId)
    return Object.keys(localStorage).filter((k) => k.startsWith(p)).map((k) => k.slice(p.length))
      .flatMap((id) => { const draft = readDraft(userId, id); return draft ? [{ id, draft }] : [] })
      .sort((a, b) => b.draft.at - a.draft.at)
  } catch { return [] }
}

const semuaFoto = (v: UmkmForm) => [...v.images, ...v.products.flatMap((p) => p.images), ...fotoJawaban(v.answers ?? {})]

/** Ganti satu foto (berdasarkan kunci) di semua tempat: foto usaha, foto produk, dan jawaban survei. */
export function tukarFoto(v: UmkmForm, lama: string, baru: { key: string; url: string }): UmkmForm {
  const tukar = <T extends { key: string }>(daftar: T[]) => daftar.map((i) => (i.key === lama ? { ...i, ...baru } : i))
  const answers = Object.fromEntries(Object.entries(v.answers).map(([k, a]): [string, AnswerValue] => [
    k, Array.isArray(a) && a.some((x) => typeof x === "object") ? tukar(a as { key: string; url: string; altText: string }[]) : a,
  ]))
  return { ...v, images: tukar(v.images), products: v.products.map((p) => ({ ...p, images: tukar(p.images) })), answers }
}

export async function dropDraft(userId: string, id: string) {
  const d = readDraft(userId, id)
  localStorage.removeItem(draftPrefix(userId) + id)
  await Promise.all(semuaFoto(d?.values ?? { images: [], products: [] } as unknown as UmkmForm).filter((i) => fotoLokal(i.url)).map((i) => hapusFoto(i.key)))
}

type Terunggah = { key: string; url: string }
export type Gagal = { status: "offline" | "login" | "conflict" | "error" | "invalid"; message: string }
export class KirimGagal extends Error {
  constructor(public hasil: Gagal) { super(hasil.message) }
}
const OFFLINE: Gagal = { status: "offline", message: "Koneksi terputus." }

async function minta(url: string, init: RequestInit, batas: number) {
  let res: Response
  try { res = await fetch(url, { ...init, signal: AbortSignal.timeout(batas) }) } catch { throw new KirimGagal(OFFLINE) }
  const data = await res.json().catch(() => ({}))
  if (res.ok) return data
  const message = data.error ?? `Server menjawab ${res.status}.`
  throw new KirimGagal({ status: res.status === 401 ? "login" : res.status === 409 ? "conflict" : "error", message })
}

export async function uploadBlob(isi: Blob): Promise<Terunggah> {
  const form = new FormData()
  form.set("file", new File([isi], "foto.jpg", { type: "image/jpeg" }))
  return minta("/api/admin/foto", { method: "POST", body: form }, 90_000)
}

/** Unggah foto yang masih di perangkat. `ganti` dipanggil per foto agar hasilnya langsung tercatat. */
export async function uploadPending(values: UmkmForm, ganti: (lama: string, baru: Terunggah) => void) {
  for (const i of semuaFoto(values).filter((f) => fotoLokal(f.url))) {
    const isi = await ambilFoto(i.key).catch(() => undefined)
    if (!isi) throw new KirimGagal({ status: "error", message: "Satu foto hilang dari perangkat. Hapus foto yang kosong, lalu ambil ulang." })
    ganti(i.key, await uploadBlob(isi))
    await hapusFoto(i.key)
  }
}

export function putUmkm(id: string, values: UmkmForm, baseRevision: number | null, clientKey: string): Promise<{ revision: number }> {
  return minta(`/api/admin/umkm/${id}`, {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ values, baseRevision, clientKey }),
  }, 20_000)
}
export async function submitUmkm(id: string): Promise<{ ok: true; submittedAt?: string | null }> {
  const hasil = await minta(`/api/admin/umkm/${id}/kirim`, { method: "POST" }, 20_000)
  if (hasil?.ok !== true) throw new KirimGagal({ status: "error", message: "Konfirmasi pengiriman dari server belum diterima." })
  return hasil
}

/** Satu isian hanya boleh ditangani satu halaman: formulir yang terbuka memegang kuncinya. */
export const draftLock = (id: string) => `umkm-draft:${id}`

/** Kirim isian yang tertinggal di perangkat tanpa membuka formulirnya. Mengembalikan null bila tuntas. */
export async function sendDraft(userId: string, id: string): Promise<Gagal | null> {
  const kerja = async (): Promise<Gagal | null> => {
    let d = readDraft(userId, id)
    if (!d) return null
    const catat = (baru: Partial<LocalDraft>) => { d = { ...d!, ...baru }; writeDraft(userId, id, d) }
    try {
      if (!d.saved) {
        const cek = umkmSchema.safeParse(d.values)
        if (!cek.success) return { status: "invalid", message: cek.error.issues[0].message }
        await uploadPending(d.values, (lama, baru) => catat({ values: tukarFoto(d!.values, lama, baru) }))
        const { revision } = await putUmkm(id, umkmSchema.parse(d.values), d.baseRevision, d.clientKey)
        catat({ baseRevision: revision, saved: true })
      }
      if (d.submit) await submitUmkm(id)
      localStorage.removeItem(draftPrefix(userId) + id)
      return null
    } catch (e) {
      return e instanceof KirimGagal ? e.hasil : { status: "error", message: "Penyimpanan di perangkat ini bermasalah." }
    }
  }
  if (!navigator.locks) return kerja()
  return navigator.locks.request(draftLock(id), { signal: AbortSignal.timeout(3_000) }, kerja)
    .catch(() => ({ status: "error" as const, message: "Sedang dibuka di tab lain." }))
}
