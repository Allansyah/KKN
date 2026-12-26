"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { AlertTriangle, ArrowLeft, ArrowRight, Check, CloudOff, FlaskConical, Loader2, Save, Send, Smartphone } from "lucide-react"
import { FormProvider, useForm, useFormContext, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { cn } from "cn"
import { PhotoQueue } from "@/features/survei/components/image-upload"
import { SubmissionStatus, type SubmissionResult } from "@/features/survei/components/submission-status"
import type { Skala } from "@/features/survei/components/system-field"
import { SurveyStepContent } from "@/features/survei/components/survey-step-content"
import { useDraftSync } from "@/features/survei/use-draft-sync"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { langkahUntuk, susunLangkah, type FormStepDef, type Langkah } from "@/features/survei/form-steps"
import { KirimGagal, submitUmkm } from "@/features/survei/offline/draft"
import { fotoJawaban, submitIssues, umkmSchema, type SurveyQ, type UmkmForm as Values } from "@/features/umkm/umkm.schema"
import { fotoLokal, hapusFoto } from "@/features/survei/offline/foto"
import "./umkm-edit.css"

const STATUS_META: Record<string, { label: string; cls: string }> = {
  VERIFIED: { label: "Disetujui", cls: "is-verified" },
  PENDING: { label: "Menunggu", cls: "is-pending" },
  REVISION: { label: "Perlu Revisi", cls: "is-revision" },
  REJECTED: { label: "Ditolak", cls: "is-rejected" },
  DRAFT: { label: "Draf", cls: "is-draft" },
}

export function UmkmForm({
  id,
  userId,
  petugas,
  initial,
  revision,
  lastClientKey,
  verificationStatus = "DRAFT",
  bisaKirim,
  categories,
  scales,
  questions,
  steps,
  revisionNote,
  selesai,
  survei = false,
  halaman = false,
}: {
  id: string
  userId: string
  petugas: string
  initial: Values
  revision: number
  lastClientKey: string | null
  verificationStatus?: string
  /** Data master dari server, atau dari bekal offline. */
  scales: Skala[]
  questions: SurveyQ[]
  /** Urutan langkah dari admin. Kosong (bekal offline lama) memakai urutan bawaan. */
  steps?: FormStepDef[]
  /** Draft atau revisi: tersimpan otomatis dan bisa dikirim untuk verifikasi. */
  bisaKirim: boolean
  categories: { id: string; name: string }[]
  revisionNote: string | null
  /** Halaman yang dibuka setelah selesai. */
  selesai: string
  /** Mode survei: layar penuh dan tetap berfungsi tanpa internet. */
  survei?: boolean
  /** Tampilan desktop: navigasi langkah di samping kiri dan kartu langkah aktif di kanan. */
  halaman?: boolean
}) {
  const form = useForm<Values>({ resolver: zodResolver(umkmSchema), defaultValues: initial, mode: "onChange" })
  const sync = useDraftSync({ id, userId, revision, lastClientKey, form, autosave: bisaKirim })
  const [langkahDipilih, setStep] = useState(0)
  // Langkah buatan admin bisa muncul atau hilang saat kategori usaha diganti.
  const kategori = useWatch({ control: form.control, name: "categoryId" })
  const langkah = susunLangkah(steps, questions, kategori)
  const step = Math.min(langkahDipilih, langkah.length - 1)
  const [daftar, setDaftar] = useState(false)
  const [mengirim, setMengirim] = useState(false)
  const [hasil, setHasil] = useState<SubmissionResult | null>(null)
  const judul = useRef<HTMLHeadingElement>(null)
  const pertama = useRef(true)
  const kunciLangkah = `umkm-langkah:${id}`

  // Android sering menutup browser saat kamera dibuka, jadi langkah terakhir diingat (khusus mode survei HP).
  useEffect(() => {
    if (halaman) return
    const n = Number(sessionStorage.getItem(kunciLangkah))
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage hanya ada di browser
    if (n > 0 && n < 50) setStep(n)
  }, [kunciLangkah, halaman])

  useEffect(() => {
    if (pertama.current) {
      pertama.current = false
      return
    }
    if (!halaman) sessionStorage.setItem(kunciLangkah, String(step))
    judul.current?.focus({ preventScroll: true })
    if (halaman) window.scrollTo({ top: 0, behavior: "smooth" })
    else judul.current?.scrollIntoView({ block: "start" })
  }, [step, kunciLangkah, halaman])

  async function simpan() {
    const st = await sync.save()
    if (st === "saved") toast.success("Data tersimpan di server.")
    else if (st === "invalid") void form.trigger()
  }
  function hapusLangkahTerakhir() {
    try {
      sessionStorage.removeItem(kunciLangkah)
    } catch {
      /* Status kiriman tidak bergantung pada sessionStorage. */
    }
  }
  async function kirim() {
    const nilai = form.getValues()
    const name = nilai.businessName.trim() || "Data UMKM"
    const kurang = submitIssues(nilai, questions)
    if (kurang.length) {
      toast.error(`Belum lengkap: ${kurang[0].message}.`)
      setStep(langkahUntuk(langkah, kurang[0].step))
      return
    }
    setMengirim(true)
    let savedOnServer = false
    try {
      const st = await sync.save()
      if (st !== "saved") {
        const message =
          st === "offline"
            ? "Koneksi ke server terputus saat menyimpan isian untuk dikirim."
            : "Isian belum siap dikirim. Kembali ke halaman tinjau untuk melihat status dan memperbaiki isian."
        if (survei) setHasil({ status: "failed", name, message, offline: st === "offline", storage: sync.preserveDraft() ? "device" : "open" })
        else toast.error("Data belum tersimpan di server, jadi belum bisa dikirim. Lihat status penyimpanan.")
        return
      }
      savedOnServer = true
      const { submittedAt } = await submitUmkm(id)
      hapusLangkahTerakhir()
      if (survei) setHasil({ status: "sent", name, submittedAt })
      else {
        toast.success("Data dikirim untuk verifikasi.")
        location.assign(selesai)
      }
    } catch (e) {
      const putus = e instanceof KirimGagal && e.hasil.status === "offline"
      const message = putus
        ? "Koneksi ke server terputus sebelum konfirmasi pengiriman diterima."
        : e instanceof Error
          ? e.message
          : "Server gagal mengirim data untuk verifikasi."
      if (survei) setHasil({ status: "failed", name, message, offline: putus, storage: savedOnServer ? "server" : sync.preserveDraft() ? "device" : "open" })
      else toast.error(message)
    } finally {
      setMengirim(false)
    }
  }
  function simpanTertunda() {
    if (!sync.queueSubmit()) return false
    hapusLangkahTerakhir()
    location.assign(selesai)
    return true
  }
  function buka(n: number) {
    setStep(n)
    setDaftar(false)
  }
  function kembaliTinjau() {
    setHasil(null)
    requestAnimationFrame(() => judul.current?.focus({ preventScroll: true }))
  }

  /** Isi satu langkah. */
  const isi = (l: Langkah, goTo: (stepKey: string) => void = (k) => setStep(langkahUntuk(langkah, k))) => (
    <SurveyStepContent step={l} categories={categories} scales={scales} questions={questions} goTo={goTo} survei={survei} />
  )

  const akhir = step === langkah.length - 1
  const currentStep = langkah[step]
  const prevStep = step > 0 ? langkah[step - 1] : null
  const nextStep = step < langkah.length - 1 ? langkah[step + 1] : null
  const stBadge = STATUS_META[verificationStatus] ?? STATUS_META.DRAFT

  if (halaman) {
    return (
      <FormProvider {...form}>
        <PhotoQueue value={true}>
          <form onSubmit={(e) => e.preventDefault()} className="umkm-edit-grid" noValidate>
            <aside className="umkm-edit-nav">
              <DaftarIsi langkah={langkah} activeStep={step} questions={questions} onPick={setStep} />
            </aside>

            <div className="umkm-edit-main">
              <div className="umkm-edit-topbar">
                <div className="umkm-edit-topbar-row">
                  <div className="umkm-edit-biz">
                    <JudulUsaha desktop />
                    <SyncLine sync={sync} lokal="Tersimpan di browser ini" desktop />
                  </div>
                  <div className="umkm-edit-actions">
                    {ISI_UJI_AKTIF && bisaKirim && <IsiUji categories={categories} scales={scales} questions={questions} />}
                    <button
                      type="button"
                      className="umkm-edit-btn-outline"
                      disabled={sync.status === "saving" || sync.status === "conflict"}
                      onClick={simpan}
                    >
                      <Save size={15} aria-hidden="true" />
                      <span>{bisaKirim ? "Simpan" : "Simpan"}</span>
                    </button>
                    {bisaKirim ? (
                      <button type="button" className="umkm-edit-btn-primary" disabled={mengirim} onClick={kirim}>
                        {mengirim ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Send size={15} aria-hidden="true" />}
                        <span>Kirim Verifikasi</span>
                      </button>
                    ) : (
                      <Link href={selesai} className="umkm-edit-btn-primary">
                        <span>Selesai</span>
                      </Link>
                    )}
                  </div>
                </div>
                <SyncDetail sync={sync} id={id} survei={false} />
              </div>

              {revisionNote && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                  <strong>Catatan revisi:</strong> <span className="whitespace-pre-line">{revisionNote}</span>
                </div>
              )}

              <section aria-labelledby="judul-langkah-aktif" className="umkm-edit-card">
                <div className="umkm-edit-card-head">
                  <h2 id="judul-langkah-aktif" ref={judul} tabIndex={-1}>
                    <span className="umkm-edit-card-num">{step + 1}</span>
                    {currentStep.name}
                  </h2>
                  <span className={`umkm-edit-status ${stBadge.cls}`}>{stBadge.label}</span>
                </div>

                {isi(currentStep)}

                <div className="umkm-edit-card-foot">
                  {prevStep && (
                    <button type="button" className="umkm-edit-btn-outline" onClick={() => setStep(step - 1)}>
                      <ArrowLeft size={15} aria-hidden="true" />
                      <span>
                        Sebelumnya: {step} {prevStep.name}
                      </span>
                    </button>
                  )}

                  <div className="umkm-edit-card-foot-right">
                    {nextStep ? (
                      <button type="button" className="umkm-edit-btn-outline" onClick={() => setStep(step + 1)}>
                        <span>
                          Berikutnya: {step + 2} {nextStep.name}
                        </span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    ) : bisaKirim ? (
                      <button type="button" className="umkm-edit-btn-primary" disabled={mengirim} onClick={kirim}>
                        {mengirim ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Send size={15} aria-hidden="true" />}
                        <span>Kirim Verifikasi</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="umkm-edit-btn-primary"
                        disabled={sync.status === "saving" || sync.status === "conflict"}
                        onClick={simpan}
                      >
                        <Save size={15} aria-hidden="true" />
                        <span>Simpan Perubahan</span>
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {petugas && <p className="umkm-edit-staff-note">Petugas pendata: {petugas}</p>}
            </div>
          </form>
        </PhotoQueue>
      </FormProvider>
    )
  }

  if (survei && hasil) {
    return (
      <SubmissionStatus
        result={hasil}
        id={id}
        listHref={selesai}
        pending={mengirim}
        canQueue={hasil.status === "failed" && hasil.offline && sync.status !== "saving"}
        onBack={kembaliTinjau}
        onRetry={kirim}
        onQueue={simpanTertunda}
      />
    )
  }

  return (
    <FormProvider {...form}>
      <PhotoQueue value={true}>
        <form onSubmit={(e) => e.preventDefault()} className="flex min-h-dvh flex-col pb-[calc(6rem+env(safe-area-inset-bottom,0px))]" noValidate>
          <header className="survey-header sticky top-0 z-20 px-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-2">
            <div className="mx-auto max-w-md">
              <div className="flex items-center gap-2">
                <Button asChild variant="ghost" size="icon-lg" className="size-11 text-white hover:bg-white/10 hover:text-white">
                  <a href={selesai} aria-label="Kembali ke daftar survei">
                    <ArrowLeft aria-hidden />
                  </a>
                </Button>
                <div className="min-w-0 flex-1">
                  <JudulUsaha survei />
                  <SyncLine sync={sync} survei />
                </div>
                <Sheet open={daftar} onOpenChange={setDaftar}>
                  <SheetTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="survey-step-trigger h-11 shrink-0 rounded-full px-3 text-xs tabular-nums"
                      aria-label={`Langkah ${step + 1} dari ${langkah.length}. Buka daftar langkah`}
                    >
                      <svg viewBox="0 0 24 24" className="size-5 -rotate-90" fill="none" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" className="text-white/25" />
                        <circle
                          cx="12"
                          cy="12"
                          r="9"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                          pathLength="100"
                          strokeDasharray={`${((step + 1) * 100) / langkah.length} 100`}
                          className="text-(--survey-blue-soft)"
                        />
                      </svg>
                      {step + 1}/{langkah.length}
                    </Button>
                  </SheetTrigger>
                  <SheetContent
                    side="bottom"
                    className="max-h-[85dvh] gap-2 overflow-y-auto rounded-t-2xl px-4 pt-5 pb-[max(1rem,env(safe-area-inset-bottom))]"
                    aria-describedby={undefined}
                  >
                    <SheetTitle>Pilih langkah</SheetTitle>
                    <StepList langkah={langkah} step={step} onPick={buka} questions={questions} />
                  </SheetContent>
                </Sheet>
              </div>
              <div className="mt-2 flex gap-1" aria-hidden>
                {langkah.map((l, i) => (
                  <span key={l.id} className={cn("h-1 min-w-0 flex-1 rounded-full", i <= step ? "bg-(--survey-blue-soft)" : "bg-white/20")} />
                ))}
              </div>
            </div>
          </header>

          <section className="mx-auto w-full max-w-[30rem] space-y-4 px-4 pt-6">
            <SyncDetail sync={sync} id={id} survei={survei} />
            {ISI_UJI_AKTIF && bisaKirim && <IsiUji categories={categories} scales={scales} questions={questions} />}
            {revisionNote && (
              <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-950">
                <strong>Catatan revisi:</strong> <span className="whitespace-pre-line">{revisionNote}</span>
              </div>
            )}
            <h2 ref={judul} tabIndex={-1} className="scroll-mt-32 text-[1.375rem] leading-7 font-semibold text-(--survey-navy) outline-none">
              {akhir ? "Tinjau & Kirim" : langkah[step].name}
            </h2>
            <div className={cn(!akhir && "rounded-xl border border-(--survey-border) bg-white p-4")}>{isi(langkah[step])}</div>
          </section>

          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-(--survey-border) bg-white px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]">
            <div className="mx-auto flex max-w-md items-center gap-2">
              <Button
                type="button"
                size="icon-lg"
                variant="outline"
                disabled={step === 0 || mengirim}
                onClick={() => setStep(step - 1)}
                aria-label="Langkah sebelumnya"
                className="survey-outline size-12"
              >
                <ArrowLeft aria-hidden />
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                className="survey-outline h-12 px-3.5"
                aria-label={bisaKirim ? "Simpan draft" : "Simpan"}
                disabled={mengirim || sync.status === "saving" || sync.status === "conflict"}
                onClick={simpan}
              >
                <Save aria-hidden />
                Simpan
              </Button>
              {!akhir ? (
                <Button
                  type="button"
                  size="lg"
                  className="h-12 flex-1 bg-(--survey-action) px-2 hover:bg-(--survey-navy)"
                  onClick={() => setStep(step + 1)}
                >
                  Lanjut
                  <ArrowRight aria-hidden />
                </Button>
              ) : bisaKirim ? (
                <Button
                  type="button"
                  size="lg"
                  className="h-12 min-w-0 flex-1 bg-(--survey-action) px-2 hover:bg-(--survey-navy)"
                  disabled={mengirim}
                  onClick={kirim}
                >
                  Kirim Verifikasi
                  {mengirim ? <Loader2 className="animate-spin" aria-hidden /> : <Send className="max-[360px]:hidden" aria-hidden />}
                </Button>
              ) : (
                <Button asChild size="lg" className="h-12 flex-1 bg-(--survey-action) hover:bg-(--survey-navy)">
                  <Link href={selesai}>Selesai</Link>
                </Button>
              )}
            </div>
          </div>
        </form>
      </PhotoQueue>
    </FormProvider>
  )
}

/** Tombol uji tampil saat `npm run dev`, atau di build produksi bila NEXT_PUBLIC_ISI_UJI="1". */
const ISI_UJI_AKTIF = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_ISI_UJI === "1"

/** KHUSUS PENGUJIAN: mengisi semua isian dengan data dan foto acak. Tidak tampil di build produksi. */
function IsiUji({ categories, scales, questions }: { categories: { id: string; name: string }[]; scales: Skala[]; questions: SurveyQ[] }) {
  const form = useFormContext<Values>()
  const [sibuk, setSibuk] = useState(false)
  async function isi() {
    setSibuk(true)
    try {
      const { buatIsianUji } = await import("@/features/survei/isi-uji")
      const v = await buatIsianUji({ categories, scales, questions })
      // Foto uji sebelumnya yang belum terunggah dibuang dari perangkat supaya tidak menumpuk.
      const lama = form.getValues()
      for (const f of [...lama.images, ...lama.products.flatMap((p) => p.images), ...fotoJawaban(lama.answers)]) if (fotoLokal(f.url)) void hapusFoto(f.key)
      for (const k of Object.keys(v) as (keyof Values)[]) form.setValue(k, v[k] as never, { shouldDirty: true, shouldValidate: true })
      toast.success(`Terisi data uji: ${v.businessName}. Klik lagi untuk data lain.`)
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSibuk(false)
    }
  }
  return (
    <Button type="button" size="lg" variant="outline" className="border-dashed border-amber-600 text-amber-900" disabled={sibuk} onClick={isi}>
      {sibuk ? <Loader2 className="animate-spin" /> : <FlaskConical />}Isi data uji
    </Button>
  )
}

function JudulUsaha({ survei = false, desktop = false }: { survei?: boolean; desktop?: boolean }) {
  const nama = useWatch<Values>({ name: "businessName" }) as string
  if (desktop) return <span className="umkm-edit-biz-title">{nama || "Data UMKM baru"}</span>
  return (
    <h1 className={cn("truncate", survei ? "text-lg leading-6 font-semibold" : "text-base leading-tight font-extrabold text-navy")}>
      {nama || "Data UMKM baru"}
    </h1>
  )
}

/** Daftar bagian formulir pada tampilan desktop. */
function DaftarIsi({
  langkah,
  activeStep,
  questions,
  onPick,
}: {
  langkah: Langkah[]
  activeStep: number
  questions: SurveyQ[]
  onPick: (n: number) => void
}) {
  const nilai = useWatch<Values>() as Values
  const kurang = submitIssues(nilai, questions)
  return (
    <nav aria-label="Bagian formulir">
      <p className="umkm-edit-nav-title">Bagian formulir</p>
      <ol className="umkm-edit-nav-list">
        {langkah.map((l, i) => {
          const n = kurang.filter((k) => langkahUntuk(langkah, k.step) === i).length
          const active = i === activeStep
          return (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => onPick(i)}
                aria-current={active ? "step" : undefined}
                className={`umkm-edit-nav-btn${active ? " is-active" : ""}`}
              >
                <span className="umkm-edit-nav-num">{i + 1}</span>
                <span className="umkm-edit-nav-label">{l.name}</span>
                {n > 0 && (
                  <span className="umkm-edit-nav-miss" title={`${n} isian wajib belum diisi`}>
                    {n}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

function StepList({ langkah, step, onPick, questions }: { langkah: Langkah[]; step: number; onPick: (n: number) => void; questions: SurveyQ[] }) {
  const { getValues } = useFormContext<Values>()
  const kurang = submitIssues(getValues(), questions)
  return (
    <ol className="divide-y">
      {langkah.map((l, i) => {
        const n = kurang.filter((k) => langkahUntuk(langkah, k.step) === i).length
        return (
          <li key={l.id}>
            <button
              type="button"
              onClick={() => onPick(i)}
              aria-current={i === step ? "step" : undefined}
              className={cn(
                "flex min-h-13 w-full items-center gap-3 rounded-md px-2 text-left focus-visible:ring-[3px] focus-visible:ring-ring",
                i === step && "bg-accent font-semibold text-navy",
              )}
            >
              <span className="w-6 text-muted-foreground tabular-nums">{i + 1}</span>
              {l.name}
              {n > 0 && <span className="ml-auto text-sm font-normal text-amber-900">{n} wajib diisi</span>}
            </button>
          </li>
        )
      })}
    </ol>
  )
}

type Sync = ReturnType<typeof useDraftSync>

/** Status satu baris, selalu terlihat. Rinciannya hanya muncul bila perlu tindakan. */
function SyncLine({
  sync: { status, savedAt, localOk },
  lokal = "Tersimpan di HP",
  survei = false,
  desktop = false,
}: {
  sync: Sync
  lokal?: string
  survei?: boolean
  desktop?: boolean
}) {
  const [Ikon, teks, warna, ikonWarna] = (
    {
      idle: [Check, "Belum ada perubahan", "text-muted-foreground", desktop ? "text-[#15803d]" : ""],
      dirty: [Smartphone, localOk ? lokal : "Isian belum tersimpan di HP", "text-muted-foreground", ""],
      saving: [Loader2, "Menyimpan ke server...", "text-muted-foreground", ""],
      saved: [Check, `Tersimpan di server ${savedAt?.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`, "text-emerald-800", "text-[#15803d]"],
      offline: [CloudOff, "Offline, BELUM terkirim", "text-amber-900", ""],
      invalid: [AlertTriangle, "Belum tersimpan di server", "text-amber-900", ""],
      conflict: [AlertTriangle, "Ada dua versi data", "text-destructive", ""],
      error: [AlertTriangle, "Belum tersimpan di server", "text-destructive", ""],
      login: [AlertTriangle, "Sesi berakhir", "text-destructive", ""],
    } as const
  )[status]
  return (
    <p role="status" className={cn("flex items-center gap-1.5 leading-tight", survei ? "text-xs text-white/85" : desktop ? `text-xs ${warna}` : `text-sm ${warna}`)}>
      <Ikon className={cn("size-3.5 shrink-0", survei && "text-(--survey-blue-soft)", ikonWarna, status === "saving" && "animate-spin")} aria-hidden />
      <span>{teks}</span>
    </p>
  )
}

function SyncDetail({ sync, id, survei }: { sync: Sync; id: string; survei: boolean }) {
  const { status, message, localOk } = sync
  const lokal = localOk ? "Isian aman di HP ini." : "Browser ini tidak mengizinkan penyimpanan di HP, jadi jangan tutup halaman."
  const teks =
    status === "conflict"
      ? "Data ini sudah diubah dari perangkat atau pengguna lain. Pilih versi yang dipakai."
      : status === "offline"
        ? `${lokal} ${survei ? "Terkirim otomatis saat ada internet dan aplikasi ini dibuka." : "Akan dikirim ulang otomatis selama halaman ini terbuka."}`
        : status === "invalid"
          ? `${message}. ${lokal}`
          : status === "error"
            ? `${message} ${lokal}`
            : status === "login"
              ? `${lokal} Masuk lagi untuk mengirimnya.`
              : !localOk
                ? lokal
                : ""
  if (!teks) return null
  return (
    <div
      className={cn(
        "mt-3 rounded-lg p-3 text-sm",
        status === "conflict" || status === "error" || status === "login" ? "bg-red-50 text-red-950" : "bg-amber-50 text-amber-950",
      )}
    >
      <p>{teks}</p>
      {status === "login" && (
        <Button asChild className="mt-3 h-11">
          <a href={`/login${survei ? `?ke=${encodeURIComponent(`/survei/isi?id=${id}`)}` : ""}`}>Masuk</a>
        </Button>
      )}
      {status === "conflict" && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" size="lg" variant="outline" onClick={sync.discardLocal}>
            Pakai data server
          </Button>
          <Button type="button" size="lg" variant="destructive" onClick={() => void sync.save(true)}>
            Timpa dengan isian saya
          </Button>
        </div>
      )}
    </div>
  )
}