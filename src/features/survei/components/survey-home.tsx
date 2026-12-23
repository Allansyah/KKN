"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ChevronDown, ChevronRight, CloudOff, CloudUpload, LayoutDashboard, Loader2, PackagePlus, Plus, RefreshCw, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { ProductDialog } from "@/features/produk/components/product-dialog"
import { PasangAplikasi } from "@/features/survei/components/pwa"
import { Button } from "@/components/ui/button"
import { cn } from "cn"
import { VERIFICATION_LABEL } from "@/lib/labels"
import { ambil, readBekal, writeBekal, type Bekal } from "@/features/survei/offline/bekal"
import { dropDraft, listDrafts, sendDraft, type Gagal, type LocalDraft } from "@/features/survei/offline/draft"
import type { SurveiHomeData } from "@/features/survei/survei.service"

type Jaringan = "muat" | "online" | "offline" | "login" | "ditolak"
type Tertunda = { id: string; draft: LocalDraft }
type Tugas = SurveiHomeData["tugas"][number]

export function SurveyHome() {
  const [bekal, setBekal] = useState<Bekal | null>(null)
  const [jaringan, setJaringan] = useState<Jaringan>("muat")
  const [tertunda, setTertunda] = useState<Tertunda[]>([])
  const [gagal, setGagal] = useState<Record<string, Gagal>>({})
  const [catatan, setCatatan] = useState<SurveiHomeData["revisionNotes"]>({})
  const [sibuk, setSibuk] = useState(false)
  const jalan = useRef(false)

  /** Ambil daftar terbaru, lalu tuntaskan isian yang masih tertinggal di HP. */
  const segarkan = useCallback(async () => {
    if (jalan.current) return
    jalan.current = true
    setSibuk(true)
    try {
      const pakaiBekal = ({ revisionNotes, ...isi }: SurveiHomeData) => {
        setBekal(writeBekal(isi))
        setCatatan(revisionNotes ?? {})
      }
      const r = await ambil<SurveiHomeData>("/api/survei")
      if (!("data" in r)) {
        const lama = readBekal()
        setBekal(lama)
        setCatatan({})
        setTertunda(lama ? listDrafts(lama.user.id) : [])
        setJaringan(r.gagal)
        return
      }
      const userId = r.data.user.id
      pakaiBekal(r.data)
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
        const baru = await ambil<SurveiHomeData>("/api/survei")
        if ("data" in baru) pakaiBekal(baru.data)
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
  const offline = jaringan === "offline"

  return (
    <div className="flex min-h-dvh flex-col bg-[#f7f6fa] text-[#191b20] [--survey-border:#c0c2d1] [--survey-muted:#414550] [--survey-navy:#092c5d] [--survey-panel:#f2f1f6]">
      <header className="bg-[#1b396a] pt-[calc(1.5rem+env(safe-area-inset-top,0px))] pb-4 text-white">
        <div className="mx-auto max-w-3xl px-4">
          <div className="flex items-start justify-between gap-2">
            <h1 className="text-2xl leading-8 font-semibold tracking-tight">Survei UMKM</h1>
            <a href="/admin/dashboard" className="-my-2 inline-flex min-h-11 shrink-0 items-center rounded-full focus-visible:outline-white">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#062752] px-3.5 py-1 text-xs font-semibold">
                <LayoutDashboard className="size-3.5" aria-hidden />Dashboard
              </span>
            </a>
          </div>
          <p className="mt-1 text-xs leading-4 text-[#d6e0f2]">{keluar ? "Sesi petugas berakhir" : [bekal.user.name, bekal.user.roleLabel].filter(Boolean).join(" · ")}</p>
          <div className="mt-4 flex min-h-11 items-center justify-between gap-2 rounded-xl bg-[#062752] px-4">
            <p role="status" className="flex items-center gap-2 text-xs leading-4">
              {offline ? <CloudOff className="size-4 shrink-0 text-[#a5cfff]" aria-hidden /> : <CloudUpload className="size-4 shrink-0 text-[#a5cfff]" aria-hidden />}
              {keluar ? "Masuk lagi untuk mengirim." : offline ? tertunda.length ? `Offline · ${tertunda.length} isian belum terkirim` : "Offline · Tetap bisa mendata" : tertunda.length ? `${tertunda.length} isian belum terkirim` : "Semua isian sudah di server"}
            </p>
            {keluar ? (
              <a href="/login?ke=/survei" className="flex min-h-11 shrink-0 items-center rounded-lg focus-visible:outline-white">
                <span className="rounded-lg bg-[#2a5c90] px-2.5 py-1 text-xs font-semibold">Masuk</span>
              </a>
            ) : (
              <button type="button" onClick={segarkan} disabled={sibuk} className="flex min-h-11 shrink-0 cursor-pointer items-center rounded-lg focus-visible:outline-white disabled:opacity-70">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#2a5c90] px-2.5 py-1 text-xs font-semibold">
                  <RefreshCw className={cn("size-3.5", sibuk && "animate-spin")} aria-hidden />
                  {offline ? "Coba lagi" : tertunda.length ? "Kirim" : "Segarkan"}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom,0px))]">
        <dl aria-label="Ringkasan survei" className="grid grid-cols-3 gap-2">
          <Ringkasan nama="Tertunda" jumlah={tertunda.length} warna="text-[#265f99]" />
          <Ringkasan nama="Revisi" jumlah={keluar ? null : revisi.length} warna="text-[#b91c1c]" />
          <Ringkasan nama="Terkirim" jumlah={keluar ? null : selesai.length} />
        </dl>

        {tertunda.length > 0 && (
          <Kelompok judul="Belum terkirim dari HP ini" jumlah={tertunda.length}>
            {tertunda.map(({ id, draft: d }) => {
              const g = gagal[id]
              const nama = keluar ? "Isian tersimpan" : d.values.businessName || "Tanpa nama"
              const masalah = !keluar && g && g.status !== "offline" && g.status !== "login" ? g.message : ""
              return (
                <li key={id} className={kartu}>
                  <Baris id={id} nama={nama} lencana={d.submit ? "siap" : "lokal"} denganHapus
                    ket={gabung(keluar ? "" : wilayahSurvei(d.values.rw, d.values.rt),
                      masalah || (d.submit ? "Siap dikirim untuk verifikasi" : "Draf tersimpan di HP"))} />
                  <Button variant="ghost" size="icon-lg" className="absolute top-1/2 right-8 size-11 -translate-y-1/2 text-[#b91c1c] hover:bg-red-50 hover:text-[#b91c1c]" disabled={sibuk} aria-label={`Hapus ${nama} dari HP`} onClick={async () => {
                    if (!confirm("Hapus isian ini dari HP? Perubahan yang belum terkirim akan hilang.")) return
                    await dropDraft(bekal.user.id, id)
                    setTertunda(listDrafts(bekal.user.id))
                  }}><Trash2 /></Button>
                </li>
              )
            })}
          </Kelompok>
        )}
        {revisi.length > 0 && (
          <Kelompok judul="Perlu revisi" jumlah={revisi.length} perhatian>
            {revisi.map((t) => (
              <li key={t.id} className={kartu}>
                <Baris id={t.id} nama={t.name} lencana="revisi"
                  ket={gabung(wilayahSurvei(t.rw, t.rt), (!offline && catatan[t.id]) || "Buka untuk melihat catatan revisi")} />
              </li>
            ))}
          </Kelompok>
        )}
        {draft.length > 0 && (
          <Kelompok judul="Draft" jumlah={draft.length}>
            {draft.map((t) => (
              <li key={t.id} className={kartu}>
                <Baris id={t.id} nama={t.name} ket={gabung(`Lengkap ${t.lengkap}%`, wilayahSurvei(t.rw, t.rt))} />
              </li>
            ))}
          </Kelompok>
        )}
        {selesai.length > 0 && (
          <details open className="group rounded-xl border border-(--survey-border) bg-white">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl bg-(--survey-panel) px-4 text-sm font-semibold text-(--survey-navy) group-open:rounded-b-none [&::-webkit-details-marker]:hidden">
              Sudah dikirim ({selesai.length})<ChevronDown className="size-4 shrink-0 -rotate-90 text-(--survey-muted) group-open:rotate-0" aria-hidden />
            </summary>
            <ul>
              {selesai.map((t) => (
                <li key={t.id} className="flex min-h-16 items-center justify-between gap-3 border-t border-(--survey-border) px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold break-words">{t.name}</p>
                    <p className="mt-1 text-xs leading-4 text-(--survey-muted)">{VERIFICATION_LABEL[t.status]}</p>
                  </div>
                  {/* Produk yang terlupa: perlu internet karena data ini sudah di server. */}
                  {t.status !== "REJECTED" && jaringan === "online" && (
                    <ProductDialog umkm={[{ id: t.id, name: t.name }]} review={!!t.tayang}>
                      <Button variant="outline" size="lg" className="shrink-0 border-(--survey-border) bg-white px-2.5 text-xs" aria-label={`Tambah produk ${t.name}`}><PackagePlus />Produk</Button>
                    </ProductDialog>
                  )}
                </li>
              ))}
            </ul>
          </details>
        )}
        {!keluar && !tertunda.length && !bekal.tugas.length && (
          <p className="rounded-xl border border-(--survey-border) bg-white p-4 text-sm text-(--survey-muted)">Belum ada data. Mulai dari usaha pertama yang Anda datangi.</p>
        )}
        <PasangAplikasi />
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-(--survey-border) bg-white pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]">
        <div className="mx-auto max-w-3xl px-4">
          <Button asChild size="lg" className="flex h-12 w-full rounded-lg bg-[#285e93] hover:bg-[#204d79]">
            <a href="/survei/isi"><Plus aria-hidden />Data UMKM Baru</a>
          </Button>
        </div>
      </div>
    </div>
  )
}

const kartu = "relative rounded-xl border border-(--survey-border) bg-white"
const gabung = (...bagian: string[]) => bagian.filter(Boolean).join(" · ")
const wilayahSurvei = (rw?: string | null, rt?: string | null) => [rw && `RW ${rw}`, rt && `RT ${rt}`].filter(Boolean).join(", ")
const lencanaSurvei = {
  siap: { teks: "Siap kirim", warna: "bg-[#acd2fc] text-[#093763]" },
  lokal: { teks: "Draft HP", warna: "bg-[#ebebf1] text-(--survey-muted)" },
  revisi: { teks: "Revisi", warna: "bg-[#fcdad7] text-[#9f1815]" },
}

function Ringkasan({ nama, jumlah, warna = "text-(--survey-navy)" }: { nama: string; jumlah: number | null; warna?: string }) {
  return (
    <div className="flex min-h-16 flex-col-reverse items-center justify-center gap-1 rounded-xl border border-(--survey-border) bg-(--survey-panel) px-1 py-2 text-center">
      <dt className="text-xs font-semibold text-(--survey-muted)">{nama}</dt>
      <dd className={cn("text-xl leading-6 font-semibold tabular-nums", warna)}>{jumlah ?? "—"}</dd>
    </div>
  )
}

function Kelompok({ judul, jumlah, perhatian, children }: { judul: string; jumlah: number; perhatian?: boolean; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="text-[0.9375rem] leading-5 font-semibold text-(--survey-navy)">{judul}</h2>
        <span className={cn("shrink-0 text-xs tabular-nums", perhatian ? "font-semibold text-[#b91c1c]" : "text-(--survey-muted)")}>{jumlah} item</span>
      </div>
      <ul className="grid gap-2">{children}</ul>
    </section>
  )
}

function Baris({ id, nama, ket, lencana, denganHapus }: { id: string; nama: string; ket: string; lencana?: keyof typeof lencanaSurvei; denganHapus?: boolean }) {
  const status = lencana && lencanaSurvei[lencana]
  return (
    <a href={`/survei/isi?id=${encodeURIComponent(id)}`} className="flex min-h-[4.75rem] items-center gap-2 rounded-xl px-4 py-3 hover:bg-[#fafafd]">
      <div className={cn("min-w-0 flex-1", denganHapus && "pr-10")}>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="max-w-full text-[0.9375rem] leading-5 font-semibold break-words">{nama}</span>
          {status && <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[0.6875rem] leading-3 font-semibold", status.warna)}>{status.teks}</span>}
        </div>
        <p className="mt-1 line-clamp-2 text-xs leading-4 break-words text-(--survey-muted)">{ket}</p>
      </div>
      <ChevronRight className="size-4 shrink-0 text-(--survey-muted)" aria-hidden />
    </a>
  )
}
