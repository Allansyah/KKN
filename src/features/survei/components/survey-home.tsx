"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ChevronDown, ChevronRight, CircleCheck, Clock, CloudOff, CloudUpload, LayoutDashboard, Loader2, Plus, RefreshCw, SquarePen, Trash2, type LucideIcon } from "lucide-react"
import { toast } from "sonner"
import { ProductDialog } from "@/features/produk/components/product-dialog"
import { PasangAplikasi } from "@/features/survei/components/pwa"
import { Button } from "@/components/ui/button"
import { cn } from "cn"
import { VERIFICATION_LABEL } from "@/lib/labels"
import { ambil, hapusBekal, readBekal, writeBekal, type Bekal } from "@/features/survei/offline/bekal"
import { dropDraft, listDrafts, sendDraft, type Gagal, type LocalDraft } from "@/features/survei/offline/draft"
import { jumlahDrafLokal } from "@/features/survei/offline/keluar"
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
      // Sesi berakhir atau sudah keluar: kunci mode survei. Isian tersimpan baru terlihat lagi setelah petugasnya masuk.
      const kunci = () => { hapusBekal(); setBekal(null); setTertunda([]); setJaringan("login") }
      if (!("data" in r)) {
        if (r.gagal === "login") return kunci()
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
        if (g?.status === "login") { kunci(); return }
        if (g?.status === "offline") { setJaringan(g.status); break }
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
        {jaringan === "login" && jumlahDrafLokal() > 0 && (
          <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">Ada isian tersimpan di HP ini yang belum terkirim. Isian itu terkunci dan akan muncul lagi setelah petugasnya masuk dengan akun yang sama.</p>
        )}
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
    <div className="flex flex-1 flex-col">
      <header className="survey-header pt-[calc(1.5rem+env(safe-area-inset-top,0px))] pb-4">
        <div className="mx-auto max-w-3xl px-4">
          <div className="flex items-start justify-between gap-2">
            <h1 className="text-[1.625rem] leading-8 font-bold">Survei UMKM</h1>
            <a href="/admin/dashboard" className="-my-2 inline-flex min-h-11 shrink-0 items-center rounded-full focus-visible:outline-white">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-(--survey-navy) px-4 py-1 text-xs font-medium">
                <LayoutDashboard className="size-3.5" aria-hidden />Dashboard
              </span>
            </a>
          </div>
          <p className="mt-1 text-xs leading-4 text-[#d6e0f2]">{keluar ? "Sesi petugas berakhir" : [bekal.user.name, bekal.user.roleLabel].filter(Boolean).join(" · ")}</p>
          <div className="mt-4 flex min-h-11 items-center justify-between gap-2 rounded-xl bg-(--survey-navy) px-4">
            <p role="status" className="flex items-center gap-2 text-xs leading-4">
              {offline ? <CloudOff className="size-4 shrink-0 text-[#a5cfff]" aria-hidden /> : <CloudUpload className="size-4 shrink-0 text-[#a5cfff]" aria-hidden />}
              {keluar ? "Masuk lagi untuk mengirim." : offline ? tertunda.length ? `Offline · ${tertunda.length} isian belum terkirim` : "Offline · Tetap bisa mendata" : tertunda.length ? `${tertunda.length} isian belum terkirim` : "Semua isian sudah di server"}
            </p>
            {keluar ? (
              <a href="/login?ke=/survei" className="flex min-h-11 shrink-0 items-center rounded-lg focus-visible:outline-white">
                <span className="rounded-lg bg-(--survey-action) px-2.5 py-1 text-xs font-semibold">Masuk</span>
              </a>
            ) : (
              <button type="button" onClick={segarkan} disabled={sibuk} className="flex min-h-11 shrink-0 cursor-pointer items-center rounded-lg focus-visible:outline-white disabled:opacity-70">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-(--survey-action) px-2.5 py-1 text-xs font-semibold">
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
          <Ringkasan nama="Tertunda" jumlah={tertunda.length} ikon={Clock} warna="border-[#296199]/20 bg-[#8dbffd]/25 text-[#084d85]" warnaIkon="text-(--survey-action)" />
          <Ringkasan nama="Revisi" jumlah={keluar ? null : revisi.length} ikon={SquarePen} warna="border-[#ba1a1a]/20 bg-[#ffdad6]/45 text-(--survey-red-deep)" warnaIkon="text-(--survey-red)" />
          <Ringkasan nama="Terkirim" jumlah={keluar ? null : selesai.length} ikon={CircleCheck} warna="border-[#15803d]/20 bg-[#dcfce7]/60 text-(--survey-green-deep)" warnaIkon="text-(--survey-green)" />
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
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 text-base font-semibold text-(--survey-navy) [&::-webkit-details-marker]:hidden">
              <span className="flex min-w-0 items-center gap-2"><CircleCheck className="size-[1.125rem] shrink-0 text-(--survey-green)" aria-hidden /><span className="survey-heading">Sudah dikirim</span><span className="rounded-full bg-[#eeedf2] px-2 py-0.5 text-xs font-medium text-(--survey-muted) tabular-nums">{selesai.length}</span></span>
              <ChevronDown className="size-5 shrink-0 text-(--survey-muted) transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <ul>
              {selesai.map((t) => (
                <li key={t.id} className="flex min-h-16 items-center justify-between gap-3 border-t border-(--survey-border) px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold break-words">{t.name}</p>
                    <p className={cn("mt-1 inline-block rounded-full px-2 py-0.5 text-xs leading-4", warnaTerkirim[t.status])}>{VERIFICATION_LABEL[t.status]}</p>
                  </div>
                  {/* Produk yang terlupa: perlu internet karena data ini sudah di server. */}
                  {t.status !== "REJECTED" && jaringan === "online" && (
                    <ProductDialog umkm={[{ id: t.id, name: t.name }]} review={!!t.tayang}>
                      <Button variant="ghost" size="lg" className="shrink-0 rounded-full p-0 hover:bg-transparent" aria-label={`Tambah produk ${t.name}`}><span className="inline-flex items-center gap-1.5 rounded-full border border-[#296199]/20 bg-[#8dbffd]/35 px-3 py-1.5 text-xs text-[#084d85] hover:bg-[#8dbffd]/55"><Plus aria-hidden />Produk</span></Button>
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
          <Button asChild size="lg" className="flex h-12 w-full rounded-lg bg-(--survey-action) hover:bg-(--survey-navy)">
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
  siap: { teks: "Siap kirim", warna: "bg-(--survey-blue-soft) text-[#084d85]" },
  lokal: { teks: "Draft HP", warna: "bg-[#eeedf2] text-(--survey-muted)" },
  revisi: { teks: "Revisi", warna: "bg-(--survey-red-soft) text-(--survey-red-deep)" },
}
const warnaTerkirim: Partial<Record<Tugas["status"], string>> = {
  VERIFIED: "bg-(--survey-green-soft) text-(--survey-green-deep)",
  PENDING: "bg-(--survey-amber-soft) text-(--survey-amber-deep)",
  REJECTED: "bg-(--survey-red-soft) text-(--survey-red-deep)",
}

function Ringkasan({ nama, jumlah, ikon: Ikon, warna, warnaIkon }: { nama: string; jumlah: number | null; ikon: LucideIcon; warna: string; warnaIkon: string }) {
  return (
    <div className={cn("flex min-h-16 flex-col-reverse gap-1 rounded-xl border p-2", warna)}>
      <dt className="text-xs leading-4 font-medium">{nama}</dt>
      <dd className="flex items-center justify-between gap-1">
        <span className="survey-heading text-[1.375rem] leading-7 font-semibold tabular-nums">{jumlah ?? "—"}</span>
        <Ikon className={cn("size-[1.125rem] shrink-0", warnaIkon)} aria-hidden />
      </dd>
    </div>
  )
}

function Kelompok({ judul, jumlah, perhatian, children }: { judul: string; jumlah: number; perhatian?: boolean; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="text-base leading-[1.375rem] font-semibold text-(--survey-navy)">{judul}</h2>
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
          <span className="max-w-full text-base leading-[1.375rem] font-semibold break-words">{nama}</span>
          {status && <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs leading-[0.875rem] font-medium", status.warna)}>{status.teks}</span>}
        </div>
        <p className="mt-1 line-clamp-2 text-xs leading-4 break-words text-(--survey-muted)">{ket}</p>
      </div>
      <ChevronRight className="size-4 shrink-0 text-(--survey-muted)" aria-hidden />
    </a>
  )
}
