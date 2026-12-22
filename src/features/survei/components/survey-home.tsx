"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ChevronRight, CloudOff, Loader2, PackagePlus, Plus, RefreshCw, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { ProductDialog } from "@/features/produk/components/product-dialog"
import { PasangAplikasi } from "@/features/survei/components/pwa"
import { Button } from "@/components/ui/button"
import { wilayah } from "@/lib/format"
import { VERIFICATION_LABEL } from "@/lib/labels"
import { ambil, readBekal, writeBekal, type Bekal } from "@/features/survei/offline/bekal"
import { dropDraft, listDrafts, sendDraft, type Gagal, type LocalDraft } from "@/features/survei/offline/draft"
import type { SurveiBekal } from "@/features/survei/survei.service"

type Jaringan = "muat" | "online" | "offline" | "login" | "ditolak"
type Tertunda = { id: string; draft: LocalDraft }
type Tugas = SurveiBekal["tugas"][number]

export function SurveyHome() {
  const [bekal, setBekal] = useState<Bekal | null>(null)
  const [jaringan, setJaringan] = useState<Jaringan>("muat")
  const [tertunda, setTertunda] = useState<Tertunda[]>([])
  const [gagal, setGagal] = useState<Record<string, Gagal>>({})
  const [sibuk, setSibuk] = useState(false)
  const jalan = useRef(false)

  /** Ambil daftar terbaru, lalu tuntaskan isian yang masih tertinggal di HP. */
  const segarkan = useCallback(async () => {
    if (jalan.current) return
    jalan.current = true
    setSibuk(true)
    try {
      const r = await ambil<SurveiBekal>("/api/survei")
      if (!("data" in r)) {
        const lama = readBekal()
        setBekal(lama)
        setTertunda(lama ? listDrafts(lama.user.id) : [])
        setJaringan(r.gagal)
        return
      }
      const userId = r.data.user.id
      setBekal(writeBekal(r.data))
      setJaringan("online")
      const antre = listDrafts(userId)
      setTertunda(antre)
      let terkirim = 0
      const masalah: Record<string, Gagal> = {}
      for (const { id } of antre) {
        const g = await sendDraft(userId, id)
        if (g) masalah[id] = g
        else terkirim++
        setTertunda(listDrafts(userId))
        if (g?.status === "offline" || g?.status === "login") { setJaringan(g.status); break }
      }
      setGagal(masalah)
      if (terkirim) {
        toast.success(`${terkirim} isian terkirim ke server.`)
        const baru = await ambil<SurveiBekal>("/api/survei")
        if ("data" in baru) setBekal(writeBekal(baru.data))
      }
    } finally {
      jalan.current = false
      setSibuk(false)
    }
  }, [])

  useEffect(() => {
     
    void segarkan()
    const muncul = () => { if (document.visibilityState === "visible") void segarkan() }
    const putus = () => setJaringan("offline")
    window.addEventListener("online", segarkan)
    window.addEventListener("offline", putus)
    document.addEventListener("visibilitychange", muncul)
    return () => { window.removeEventListener("online", segarkan); window.removeEventListener("offline", putus); document.removeEventListener("visibilitychange", muncul) }
  }, [segarkan])
  // Sinyal lemah tidak selalu memicu kejadian "online".
  useEffect(() => {
    if (jaringan !== "offline") return
    const t = setInterval(segarkan, 30_000)
    return () => clearInterval(t)
  }, [jaringan, segarkan])

  if (jaringan === "muat") return <p role="status" className="m-auto flex items-center gap-2 p-10 text-muted-foreground"><Loader2 className="size-5 animate-spin" />Memuat daftar survei...</p>
  if (!bekal || jaringan === "ditolak") {
    const offline = jaringan === "offline"
    return (
      <main className="m-auto flex w-full max-w-sm flex-col items-start gap-4 p-6">
        <h1 className="text-2xl font-extrabold text-navy">Survei UMKM</h1>
        <p className="text-muted-foreground">{offline ? "Masuk sekali saat ada internet. Setelah itu pendataan bisa dilakukan tanpa sinyal." : jaringan === "ditolak" ? "Akun ini tidak punya izin mendata UMKM." : "Masuk dengan akun petugas untuk mulai mendata."}</p>
        {offline ? <Button size="xl" className="w-full" disabled={sibuk} onClick={segarkan}><RefreshCw />Coba lagi</Button>
          : <Button asChild size="xl" className="w-full"><a href={jaringan === "ditolak" ? "/admin/dashboard" : "/login?ke=/survei"}>{jaringan === "ditolak" ? "Ke dashboard" : "Masuk"}</a></Button>}
      </main>
    )
  }

  const keluar = jaringan === "login"
  const idLokal = new Set(tertunda.map((t) => t.id))
  const tugas = keluar ? [] : bekal.tugas.filter((t) => !idLokal.has(t.id))
  const pilih = (...s: Tugas["status"][]) => tugas.filter((t) => s.includes(t.status))
  const revisi = pilih("REVISION"), draft = pilih("DRAFT"), selesai = pilih("PENDING", "VERIFIED", "REJECTED")

  return (
    <>
      <header className="field px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-3xl font-extrabold tracking-tight">Survei UMKM</h1>
              <p className="mt-1 truncate text-di-navy">{bekal.user.name}</p>
            </div>
            <a href="/admin/dashboard" className="tautan shrink-0 text-sm">Dashboard</a>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3" role="status">
            <p className="flex min-h-11 items-center gap-2 text-sm">
              {jaringan === "offline" && <CloudOff className="size-5 shrink-0 text-langit" aria-hidden />}
              {jaringan === "offline" ? "Offline. Tetap bisa mendata." : keluar ? "Sesi berakhir. Masuk lagi untuk mengirim." : tertunda.length ? `${tertunda.length} isian belum terkirim` : "Semua isian sudah di server"}
            </p>
            {keluar ? <Button asChild size="lg"><a href="/login?ke=/survei">Masuk</a></Button>
              : <Button variant="ghost" size="lg" className="-mr-4 hover:bg-navy-dalam hover:text-card" disabled={sibuk} onClick={segarkan}><RefreshCw className={sibuk ? "animate-spin" : ""} />{tertunda.length ? "Kirim" : "Segarkan"}</Button>}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 pt-6 pb-32">
        {tertunda.length > 0 && (
          <Kelompok judul="Belum terkirim dari HP ini">
            {tertunda.map(({ id, draft: d }) => {
              const g = gagal[id]
              return (
                <li key={id} className="flex items-center">
                  <Baris id={id} nama={keluar ? "Isian tersimpan" : d.values.businessName || "Tanpa nama"}
                    ket={g && g.status !== "offline" ? `${g.message} Buka untuk memperbaiki.` : d.submit ? "Siap dikirim untuk verifikasi" : "Draft, menunggu internet"} />
                  <Button variant="ghost" size="icon-lg" className="size-12 text-destructive" disabled={sibuk} aria-label={`Hapus ${d.values.businessName || "isian tanpa nama"} dari HP`} onClick={async () => {
                    if (!confirm("Hapus isian ini dari HP? Perubahan yang belum terkirim akan hilang.")) return
                    await dropDraft(bekal.user.id, id)
                    setTertunda(listDrafts(bekal.user.id))
                  }}><Trash2 /></Button>
                </li>
              )
            })}
          </Kelompok>
        )}
        {revisi.length > 0 && <Kelompok judul="Perlu revisi">{revisi.map((t) => <li key={t.id}><Baris id={t.id} nama={t.name} ket={wilayah(t.rw, t.rt) || "Wilayah belum diisi"} /></li>)}</Kelompok>}
        {draft.length > 0 && <Kelompok judul="Draft">{draft.map((t) => <li key={t.id}><Baris id={t.id} nama={t.name} ket={`Lengkap ${t.lengkap}%${t.rw ? `, ${wilayah(t.rw, t.rt)}` : ""}`} /></li>)}</Kelompok>}
        {selesai.length > 0 && (
          <details className="group">
            <summary className="flex min-h-12 cursor-pointer items-center justify-between text-lg font-extrabold text-navy">Sudah dikirim ({selesai.length})<ChevronRight className="size-5 group-open:rotate-90" aria-hidden /></summary>
            <ul className="divide-y">
              {selesai.map((t) => (
                <li key={t.id} className="flex min-h-14 items-center justify-between gap-3 py-2">
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{t.name}</span><span className="block text-sm text-muted-foreground">{VERIFICATION_LABEL[t.status]}</span></span>
                  {/* Produk yang terlupa: perlu internet karena data ini sudah di server. */}
                  {t.status !== "REJECTED" && jaringan === "online" && (
                    <ProductDialog umkm={[{ id: t.id, name: t.name }]} review={!!t.tayang}>
                      <Button variant="outline" size="lg" className="shrink-0" aria-label={`Tambah produk ${t.name}`}><PackagePlus />Produk</Button>
                    </ProductDialog>
                  )}
                </li>
              ))}
            </ul>
          </details>
        )}
        {!keluar && !tertunda.length && !bekal.tugas.length && <p className="text-lead text-muted-foreground">Belum ada data. Mulai dari usaha pertama yang Anda datangi.</p>}
        <PasangAplikasi />
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button asChild size="xl" className="mx-auto flex w-full max-w-3xl"><a href="/survei/isi"><Plus />Data UMKM baru</a></Button>
      </div>
    </>
  )
}

const Kelompok = ({ judul, children }: { judul: string; children: React.ReactNode }) => (
  <section><h2 className="mb-1 text-lg font-extrabold text-navy">{judul}</h2><ul className="divide-y">{children}</ul></section>
)
function Baris({ id, nama, ket }: { id: string; nama: string; ket: string }) {
  return (
    <a href={`/survei/isi?id=${id}`} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2">
      <span className="min-w-0 flex-1"><span className="block truncate text-base font-semibold">{nama}</span><span className="block text-sm text-muted-foreground">{ket}</span></span>
      <ChevronRight className="size-5 shrink-0 text-biru" aria-hidden />
    </a>
  )
}
