"use client"

import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { UmkmForm } from "@/features/survei/components/umkm-form"
import { Button } from "@/components/ui/button"
import { uuid } from "@/lib/format"
import { ambil, hapusBekal, readBekal, writeBekal } from "@/features/survei/offline/bekal"
import { readDraft } from "@/features/survei/offline/draft"
import { EMPTY_UMKM } from "@/features/umkm/umkm.schema"
import type { Survei } from "@/features/survei/survei.service"

type Keadaan = { tahap: "muat" } | { tahap: "isi"; id: string; survei: Survei } | { tahap: "gagal"; judul: string; pesan: string; href: string; tombol: string }
const DAFTAR = "/survei"

/** Tanpa id berarti pendataan baru. ID dibuat di perangkat, jadi bisa dimulai tanpa internet. */
async function siapkan(): Promise<Keadaan> {
  const q = new URLSearchParams(location.search)
  const id = q.get("id") ?? uuid()
  const baru = !q.get("id") || q.has("baru")
  if (!q.get("id")) history.replaceState(history.state, "", `${location.pathname}?id=${id}&baru=1`)

  const bekal = readBekal()
  const r = await ambil<Survei>(`/api/survei/${encodeURIComponent(id)}`)
  if ("data" in r) {
    writeBekal({
      tugas: bekal?.user.id === r.data.user.id ? bekal.tugas : [], user: r.data.user,
      categories: r.data.categories, scales: r.data.scales, questions: r.data.questions, steps: r.data.steps,
    })
    return { tahap: "isi", id, survei: r.data }
  }
  const masuk = `/login?ke=${encodeURIComponent(`/survei/isi?id=${id}`)}`
  // Sesi berakhir atau sudah keluar: isian yang tersimpan di HP tidak dibuka sampai petugasnya masuk lagi.
  if (r.gagal === "login") {
    hapusBekal()
    return { tahap: "gagal", judul: "Masuk dulu", pesan: "Isian yang tersimpan di HP ini terkunci sampai Anda masuk lagi dengan akun yang sama.", href: masuk, tombol: "Masuk" }
  }
  if (r.gagal === "ditolak") return { tahap: "gagal", judul: "Data ini terkunci", pesan: "Sudah dikirim untuk verifikasi, atau bukan tugas Anda.", href: `/admin/umkm/${id}`, tombol: "Lihat data" }
  const draft = bekal && readDraft(bekal.user.id, id)
  if (!bekal) {
    return { tahap: "gagal", judul: "Perlu internet", pesan: "Masuk sekali saat ada internet. Setelah itu pendataan bisa dilakukan tanpa sinyal.", href: DAFTAR, tombol: "Coba lagi" }
  }
  if (!draft && !baru) {
    return { tahap: "gagal", judul: "Belum ada di HP ini", pesan: "Data ini hanya tersimpan di server. Buka lagi saat ada internet.", href: DAFTAR, tombol: "Kembali ke daftar" }
  }
  return {
    tahap: "isi", id,
    survei: {
      ada: false, user: bekal.user, petugas: bekal.user.name, categories: bekal.categories,
      verificationStatus: "DRAFT",
      // Bekal dari versi sebelumnya belum membawa skala, pertanyaan, dan langkah.
      scales: bekal.scales ?? [], questions: bekal.questions ?? [], steps: bekal.steps ?? [], initial: EMPTY_UMKM, bisaKirim: true, revisionNote: null,
      revision: draft?.baseRevision ?? 0, lastClientKey: draft?.clientKey ?? null,
    },
  }
}

export function SurveyForm() {
  const [k, setK] = useState<Keadaan>({ tahap: "muat" })
  useEffect(() => {
    let lepas = false
    void siapkan().then((h) => { if (!lepas) setK(h) })
    return () => { lepas = true }
  }, [])
  if (k.tahap === "muat") return <p role="status" className="m-auto flex items-center gap-2 p-10 text-muted-foreground"><Loader2 className="size-5 animate-spin" />Membuka formulir...</p>
  if (k.tahap === "gagal") {
    return (
      <main className="m-auto flex w-full max-w-sm flex-col items-start gap-4 p-6">
        <h1 className="text-2xl font-extrabold text-navy">{k.judul}</h1>
        <p className="text-muted-foreground">{k.pesan}</p>
        <Button asChild size="xl" className="w-full"><a href={k.href}>{k.tombol}</a></Button>
      </main>
    )
  }
  const { user, ...s } = k.survei
  return <main className="flex-1"><UmkmForm id={k.id} userId={user.id} {...s} selesai={DAFTAR} survei /></main>
}
