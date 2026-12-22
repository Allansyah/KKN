"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { AlertTriangle, ArrowLeft, ArrowRight, Check, CloudOff, ListChecks, Loader2, Plus, Save, Send, Smartphone, Trash2 } from "lucide-react"
import { FormProvider, useFieldArray, useForm, useFormContext, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { cn } from "cn"
import { AreaField, CheckField, MultiCheck, SelectField, TextField } from "@/components/forms/fields"
import { ImageUpload, PhotoQueue } from "@/components/forms/image-upload"
import { LocationStep } from "@/components/forms/location-step"
import { ProductFields } from "@/components/forms/product-fields"
import { ReviewStep } from "@/components/forms/review-step"
import { SurveyQuestions } from "@/components/forms/survey-questions"
import { useDraftSync } from "@/components/forms/use-draft-sync"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import {
  ASSISTANCE_LABEL, BUSINESS_STATUS_LABEL, CONSENT_TEXT, CONSENT_VERSION, DAYS, IMAGE_TYPE_LABEL, LEGAL_LABEL, ONLINE_READY_LABEL, PAYMENTS, PLATFORM_LABEL, keys,
} from "@/lib/labels"
import { langkahUntuk, susunLangkah, type FormStepDef, type Langkah } from "@/lib/form-steps"
import { KirimGagal, submitUmkm } from "@/lib/offline/draft"
import { emptyProduct, submitIssues, umkmSchema, type SurveyQ, type UmkmForm as Values } from "@/lib/validation/umkm"

type Skala = { id: string; name: string; description: string | null }
const opsi = (o: Record<string, string>) => Object.entries(o).map(([value, label]) => ({ value, label }))
const sama = (a: readonly string[]) => a.map((x) => ({ value: x, label: x }))

export function UmkmForm({ id, userId, petugas, initial, revision, lastClientKey, bisaKirim, categories, scales, questions, steps, revisionNote, selesai, survei = false, halaman = false }: {
  id: string; userId: string; petugas: string; initial: Values; revision: number; lastClientKey: string | null
  /** Data master dari server, atau dari bekal offline. */
  scales: Skala[]; questions: SurveyQ[]
  /** Urutan langkah dari admin. Kosong (bekal offline lama) memakai urutan bawaan. */
  steps?: FormStepDef[]
  /** Draft atau revisi: tersimpan otomatis dan bisa dikirim untuk verifikasi. */
  bisaKirim: boolean; categories: { id: string; name: string }[]; revisionNote: string | null
  /** Halaman yang dibuka setelah selesai. */
  selesai: string
  /** Mode survei: layar penuh dan tetap berfungsi tanpa internet. */
  survei?: boolean
  /** Tampilan desktop: semua langkah dalam satu halaman dengan daftar isi di samping. */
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
  const judul = useRef<HTMLHeadingElement>(null)
  const pertama = useRef(true)
  const kunciLangkah = `umkm-langkah:${id}`

  // Android sering menutup browser saat kamera dibuka, jadi langkah terakhir diingat.
  useEffect(() => {
    const n = Number(sessionStorage.getItem(kunciLangkah))
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage hanya ada di browser
    if (n > 0 && n < 50) setStep(n)
  }, [kunciLangkah])
  useEffect(() => {
    if (pertama.current) { pertama.current = false; return }
    sessionStorage.setItem(kunciLangkah, String(step))
    judul.current?.focus({ preventScroll: true })
    judul.current?.scrollIntoView({ block: "start" })
  }, [step, kunciLangkah])

  async function simpan() {
    const st = await sync.save()
    if (st === "saved") toast.success("Data tersimpan di server.")
    else if (st === "invalid") void form.trigger()
  }
  async function kirim() {
    setMengirim(true)
    try {
      const st = await sync.save()
      if (st === "offline" && survei) {
        const kurang = submitIssues(form.getValues(), questions)
        if (kurang.length) { toast.error(`Belum lengkap: ${kurang[0].message}.`); return }
        sync.queueSubmit()
        sessionStorage.removeItem(kunciLangkah)
        location.assign(selesai)
        return
      }
      if (st !== "saved") {
        toast.error("Data belum tersimpan di server, jadi belum bisa dikirim. Lihat status penyimpanan.")
        return
      }
      await submitUmkm(id)
      sessionStorage.removeItem(kunciLangkah)
      toast.success("Data dikirim untuk verifikasi.")
      location.assign(selesai)
    } catch (e) {
      const putus = e instanceof KirimGagal && e.hasil.status === "offline"
      toast.error(putus ? "Koneksi terputus. Data sudah tersimpan, tetapi belum dikirim untuk verifikasi." : (e as Error).message)
    } finally {
      setMengirim(false)
    }
  }
  function buka(n: number) { setStep(n); setDaftar(false) }

  /** Isi satu langkah. Dipakai per langkah (HP) maupun semuanya sekaligus (desktop). */
  const isi = (l: Langkah, goTo: (step: string) => void = (k) => setStep(langkahUntuk(langkah, k))) => (
    <div className="flex flex-col gap-6">
            {l.isianBawaan && l.bawaan === "IDENTITAS" && <IdentityStep categories={categories} scales={scales} />}
            {l.isianBawaan && l.bawaan === "LOKASI" && <LocationStep />}
            {l.isianBawaan && l.bawaan === "LEGALITAS" && <LegalStep />}
            {l.isianBawaan && l.bawaan === "PRODUK" && <ProductStep />}
            {l.isianBawaan && l.bawaan === "PEMESANAN" && <OrderStep />}
            {l.isianBawaan && l.bawaan === "MEDSOS" && (
              <div className="grid gap-5 sm:grid-cols-2">
                <p className="text-sm text-muted-foreground sm:col-span-2">Isi yang ada saja. Salin tautannya dari tombol Bagikan di aplikasi pemilik.</p>
                {keys(PLATFORM_LABEL).map((p) => <TextField key={p} name={`social.${p}`} label={PLATFORM_LABEL[p]} type="url" inputMode="url" autoCapitalize="none" autoCorrect="off" placeholder="https://" />)}
              </div>
            )}
            {l.isianBawaan && l.bawaan === "FOTO" && (
              <div className="flex flex-col gap-8">
                {(["STOREFRONT", "PRODUCT", "PACKAGING", "PRODUCTION", "OTHER"] as const).map((t) => (
                  <TypedImages key={t} type={t} hint={t === "PRODUCTION" ? "Hanya bila pemilik bersedia." : t === "PRODUCT" ? "Foto per produk diisi di langkah Produk." : undefined} />
                ))}
              </div>
            )}
            {l.isianBawaan && l.bawaan === "SURVEI" && (
              <div className="flex flex-col gap-6">
                <p className="text-sm text-muted-foreground">Semua isian di langkah ini internal dan tidak ditampilkan ke publik.</p>
                <AreaField name="challenges" label="Kendala utama usaha" />
                <MultiCheck name="assistance" label="Kebutuhan pendampingan" options={opsi(ASSISTANCE_LABEL)} />
                <AreaField name="hopes" label="Harapan pemilik terhadap pengembangan UMKM" />
                <AreaField name="notes" label="Catatan petugas survei" />
              </div>
            )}
            {l.akhir === "PERSETUJUAN" && (
              <div className="flex flex-col gap-3">
                <p className="mb-1">Bacakan satu per satu kepada pemilik. Centang hanya yang disetujui. Bagian yang tidak disetujui tidak akan tampil di website.</p>
                {keys(CONSENT_TEXT).map((c) => <CheckField key={c} name={`consents.${c}`} label={CONSENT_TEXT[c]} hint={c === "ADMIN_DATA" ? "Wajib sebelum data dikirim" : undefined} />)}
                <p className="text-sm text-muted-foreground">Tanggal dan nama petugas dicatat otomatis. Versi pernyataan {CONSENT_VERSION}.</p>
              </div>
            )}
            {!l.isianBawaan && <p className="text-sm text-muted-foreground">Jawaban di langkah ini internal dan tidak ditampilkan ke publik.</p>}
            <SurveyQuestions questions={l.questions} judul={l.isianBawaan ? "Pertanyaan tambahan" : undefined} />
      {l.akhir === "TINJAU" && <ReviewStep categories={categories} scales={scales} questions={questions} goTo={goTo} />}
    </div>
  )

  const akhir = step === langkah.length - 1
  const lompat = (n: number) => document.getElementById(`langkah-${n}`)?.scrollIntoView({ behavior: "smooth", block: "start" })

  if (halaman) return (
    <FormProvider {...form}>
      <PhotoQueue value={true}>
      <form onSubmit={(e) => e.preventDefault()} className="mx-auto grid max-w-6xl gap-x-8 pb-16 lg:grid-cols-[13rem_minmax(0,1fr)]" noValidate>
        <aside className="hidden lg:block">
          <div className="sticky top-6"><DaftarIsi langkah={langkah} questions={questions} onPick={lompat} /></div>
        </aside>
        <div className="flex min-w-0 flex-col gap-6">
          <div className="sticky top-14 z-20 -mx-4 border-b bg-card px-4 py-3 sm:mx-0 sm:rounded-b-xl sm:border sm:border-t-0 lg:top-0">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="min-w-0 flex-1 basis-56">
                <JudulUsaha />
                <SyncLine sync={sync} lokal="Tersimpan di browser ini" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="lg" variant="outline" disabled={sync.status === "saving" || sync.status === "conflict"} onClick={simpan}><Save />{bisaKirim ? "Simpan draft" : "Simpan"}</Button>
                {bisaKirim
                  ? <Button type="button" size="lg" disabled={mengirim} onClick={kirim}>{mengirim ? <Loader2 className="animate-spin" /> : <Send />}Kirim verifikasi</Button>
                  : <Button asChild size="lg"><Link href={selesai}>Selesai</Link></Button>}
              </div>
            </div>
            <SyncDetail sync={sync} id={id} survei={false} />
          </div>
          {revisionNote && (
            <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-950"><strong>Catatan revisi:</strong> <span className="whitespace-pre-line">{revisionNote}</span></div>
          )}
          {langkah.map((l, i) => (
            <section key={l.id} id={`langkah-${i}`} aria-labelledby={`judul-langkah-${i}`} className="scroll-mt-36 rounded-xl border bg-card p-5 sm:p-6 lg:scroll-mt-28">
              <h2 id={`judul-langkah-${i}`} className="mb-5 text-xl font-extrabold text-navy"><span className="mr-2 text-muted-foreground tabular-nums">{i + 1}</span>{l.name}</h2>
              {isi(l, (k) => lompat(langkahUntuk(langkah, k)))}
            </section>
          ))}
          {petugas && <p className="text-sm text-muted-foreground">Petugas: {petugas}</p>}
        </div>
      </form>
      </PhotoQueue>
    </FormProvider>
  )
  return (
    <FormProvider {...form}>
      <PhotoQueue value={true}>
      <form onSubmit={(e) => e.preventDefault()} className={cn("mx-auto flex max-w-3xl flex-col pb-28", survei && "px-4")} noValidate>
        <div className={cn("sticky z-20 -mx-4 bg-card px-4 pt-2 pb-3 shadow-[0_1px_0_var(--border)] sm:mx-0 sm:rounded-b-xl", survei ? "top-0 pt-[max(0.5rem,env(safe-area-inset-top))]" : "top-14 lg:top-0")}>
          <div className="flex items-center gap-2">
            {survei && <Button asChild variant="ghost" size="icon-lg" className="-ml-2 size-12"><a href={selesai} aria-label="Kembali ke daftar survei"><ArrowLeft className="size-5" /></a></Button>}
            <div className="min-w-0 flex-1">
              {survei && <JudulUsaha />}
              <SyncLine sync={sync} />
            </div>
            <Sheet open={daftar} onOpenChange={setDaftar}>
              <SheetTrigger asChild><Button type="button" variant="outline" className="h-12 px-3 tabular-nums lg:hidden" aria-label={`Langkah ${step + 1} dari ${langkah.length}. Buka daftar langkah`}>{step + 1}/{langkah.length}<ListChecks /></Button></SheetTrigger>
              <SheetContent side="bottom" className="max-h-[85dvh] gap-2 overflow-y-auto rounded-t-2xl px-4 pt-5 pb-[max(1rem,env(safe-area-inset-bottom))]" aria-describedby={undefined}>
                <SheetTitle>Pilih langkah</SheetTitle>
                <StepList langkah={langkah} step={step} onPick={buka} questions={questions} />
              </SheetContent>
            </Sheet>
          </div>
          <div className="mt-3 flex gap-1 lg:hidden" aria-hidden>
            {langkah.map((l, i) => <span key={l.id} className={cn("h-1 flex-1 rounded-full", i <= step ? "bg-biru" : "bg-border")} />)}
          </div>
          <nav aria-label="Langkah formulir" className="mt-2 hidden gap-1 lg:flex">
            {langkah.map((l, i) => (
              <button
                key={l.id} type="button" onClick={() => buka(i)} aria-current={i === step ? "step" : undefined}
                className={cn("min-h-11 flex-1 border-t-4 px-1 text-xs whitespace-nowrap focus-visible:ring-[3px] focus-visible:ring-ring",
                  i === step ? "border-biru font-semibold text-biru" : i < step ? "border-cyan" : "border-border text-muted-foreground")}
              >{l.name}</button>
            ))}
          </nav>
          {sync.status !== "offline" && <SyncDetail sync={sync} id={id} survei={survei} />}
        </div>
        {sync.status === "offline" && <SyncDetail sync={sync} id={id} survei={survei} />}

        {revisionNote && (
          <div className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-950"><strong>Catatan revisi:</strong> <span className="whitespace-pre-line">{revisionNote}</span></div>
        )}

        <section className="pt-6 sm:mt-5 sm:rounded-xl sm:border sm:bg-card sm:p-6">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2 ref={judul} tabIndex={-1} className="scroll-mt-40 text-2xl font-extrabold text-navy outline-none">{langkah[step].name}</h2>
            {petugas && <span className="text-sm text-muted-foreground max-sm:hidden">Petugas: {petugas}</span>}
          </div>
          {isi(langkah[step])}
        </section>

        <div className={cn("fixed inset-x-0 bottom-0 z-20 border-t bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]", !survei && "lg:left-64")}>
          <div className="mx-auto flex max-w-3xl items-center gap-2">
            <Button type="button" size="xl" variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)} aria-label="Langkah sebelumnya" className="max-sm:w-13 max-sm:px-0"><ArrowLeft /><span className="max-sm:hidden">Sebelumnya</span></Button>
            <Button type="button" size="xl" variant="outline" className="max-sm:w-13 max-sm:px-0 sm:ml-auto" aria-label={bisaKirim ? "Simpan draft" : "Simpan"} disabled={sync.status === "saving" || sync.status === "conflict"} onClick={simpan}><Save /><span className="max-sm:hidden">{bisaKirim ? "Simpan draft" : "Simpan"}</span></Button>
            {!akhir ? <Button type="button" size="xl" className="max-sm:flex-1" onClick={() => setStep(step + 1)}>Lanjut<ArrowRight /></Button>
              : bisaKirim ? <Button type="button" size="xl" className="max-sm:flex-1" disabled={mengirim} onClick={kirim}>{mengirim ? <Loader2 className="animate-spin" /> : <Send />}Kirim verifikasi</Button>
              : <Button asChild size="xl" className="max-sm:flex-1"><Link href={selesai}>Selesai</Link></Button>}
          </div>
        </div>
      </form>
      </PhotoQueue>
    </FormProvider>
  )
}

function JudulUsaha() {
  const nama = useWatch<Values>({ name: "businessName" }) as string
  return <h1 className="truncate text-base leading-tight font-extrabold text-navy">{nama || "Data UMKM baru"}</h1>
}

/** Daftar isi tampilan desktop: menandai bagian yang sedang dibaca dan isian wajib yang kurang. */
function DaftarIsi({ langkah, questions, onPick }: { langkah: Langkah[]; questions: SurveyQ[]; onPick: (n: number) => void }) {
  const nilai = useWatch<Values>() as Values
  const kurang = submitIssues(nilai, questions)
  const [aktif, setAktif] = useState(0)
  const jumlah = langkah.length
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      const lihat = es.filter((e) => e.isIntersecting).map((e) => Number(e.target.id.split("-")[1]))
      if (lihat.length) setAktif(Math.min(...lihat))
    }, { rootMargin: "-20% 0px -60% 0px" })
    for (let i = 0; i < jumlah; i++) { const el = document.getElementById(`langkah-${i}`); if (el) io.observe(el) }
    return () => io.disconnect()
  }, [jumlah])
  return (
    <nav aria-label="Bagian formulir">
      <p className="mb-2 px-3 text-sm font-semibold text-muted-foreground">Bagian formulir</p>
      <ol className="flex flex-col gap-0.5">
        {langkah.map((l, i) => {
          const n = kurang.filter((k) => langkahUntuk(langkah, k.step) === i).length
          return (
            <li key={l.id}>
              <button type="button" onClick={() => onPick(i)} aria-current={i === aktif ? "location" : undefined}
                className={cn("flex min-h-10 w-full items-center gap-2 rounded-md px-3 text-left text-sm focus-visible:ring-[3px] focus-visible:ring-ring hover:bg-accent", i === aktif && "bg-accent font-semibold text-navy")}>
                <span className="w-4 text-muted-foreground tabular-nums">{i + 1}</span><span className="min-w-0 flex-1">{l.name}</span>
                {n > 0 && <span className="text-xs font-normal text-amber-900" title={`${n} isian wajib belum diisi`}>{n}</span>}
              </button>
            </li>
          )
        })}
      </ol>
      {kurang.length > 0 && <p className="mt-3 px-3 text-xs text-muted-foreground">Angka di kanan: isian wajib yang belum diisi sebelum dikirim.</p>}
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
            <button type="button" onClick={() => onPick(i)} aria-current={i === step ? "step" : undefined} className={cn("flex min-h-13 w-full items-center gap-3 rounded-md px-2 text-left focus-visible:ring-[3px] focus-visible:ring-ring", i === step && "bg-accent font-semibold text-navy")}>
              <span className="w-6 text-muted-foreground tabular-nums">{i + 1}</span>{l.name}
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
function SyncLine({ sync: { status, savedAt }, lokal = "Tersimpan di HP" }: { sync: Sync; lokal?: string }) {
  const [Ikon, teks, warna] = ({
    idle: [Check, "Belum ada perubahan", "text-muted-foreground"],
    dirty: [Smartphone, lokal, "text-muted-foreground"],
    saving: [Loader2, "Menyimpan ke server...", "text-muted-foreground"],
    saved: [Check, `Tersimpan di server ${savedAt?.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`, "text-emerald-800"],
    offline: [CloudOff, "Offline, BELUM terkirim", "text-amber-900"],
    invalid: [AlertTriangle, "Belum tersimpan di server", "text-amber-900"],
    conflict: [AlertTriangle, "Ada dua versi data", "text-destructive"],
    error: [AlertTriangle, "Belum tersimpan di server", "text-destructive"],
    login: [AlertTriangle, "Sesi berakhir", "text-destructive"],
  } as const)[status]
  return <p role="status" className={cn("flex items-center gap-1.5 text-sm leading-tight", warna)}><Ikon className={cn("size-4 shrink-0", status === "saving" && "animate-spin")} aria-hidden /><span>{teks}</span></p>
}

function SyncDetail({ sync, id, survei }: { sync: Sync; id: string; survei: boolean }) {
  const { status, message, localOk } = sync
  const lokal = localOk ? "Isian aman di HP ini." : "Browser ini tidak mengizinkan penyimpanan di HP, jadi jangan tutup halaman."
  const teks = status === "conflict" ? "Data ini sudah diubah dari perangkat atau pengguna lain. Pilih versi yang dipakai."
    : status === "offline" ? `${lokal} ${survei ? "Terkirim otomatis saat ada internet dan aplikasi ini dibuka." : "Akan dikirim ulang otomatis selama halaman ini terbuka."}`
    : status === "invalid" ? `${message}. ${lokal}` : status === "error" ? `${message} ${lokal}`
    : status === "login" ? `${lokal} Masuk lagi untuk mengirimnya.`
    : !localOk ? lokal : ""
  if (!teks) return null
  return (
    <div className={cn("mt-3 rounded-lg p-3 text-sm", status === "conflict" || status === "error" || status === "login" ? "bg-red-50 text-red-950" : "bg-amber-50 text-amber-950")}>
      <p>{teks}</p>
      {status === "login" && <Button asChild className="mt-3 h-11"><a href={`/login${survei ? `?ke=${encodeURIComponent(`/survei/isi?id=${id}`)}` : ""}`}>Masuk</a></Button>}
      {status === "conflict" && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" size="lg" variant="outline" onClick={sync.discardLocal}>Pakai data server</Button>
          <Button type="button" size="lg" variant="destructive" onClick={() => void sync.save(true)}>Timpa dengan isian saya</Button>
        </div>
      )}
    </div>
  )
}

function IdentityStep({ categories, scales }: { categories: { id: string; name: string }[]; scales: Skala[] }) {
  const skalaId = useWatch<Values, "scaleId">({ name: "scaleId" })
  const skala = scales.find((k) => k.id === skalaId)
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextField name="businessName" label="Nama usaha" hint="Isi ini dulu agar draft bisa disimpan ke server" autoCapitalize="words" autoComplete="off" />
      <TextField name="brand" label="Merek atau brand" />
      <TextField name="ownerName" label="Nama pemilik" autoCapitalize="words" autoComplete="off" />
      <TextField name="privatePhone" label="Nomor kontak pemilik" internal type="tel" placeholder="0812..." />
      <SelectField name="categoryId" label="Kategori usaha" placeholder="Pilih kategori" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
      <TextField name="subcategory" label="Subkategori" placeholder="Contoh: Katering" />
      <SelectField name="scaleId" label="Skala usaha" internal placeholder="Belum diketahui" options={scales.map((k) => ({ value: k.id, label: k.name }))} hint={skala?.description ?? "Ditentukan dari modal usaha atau hasil penjualan per tahun"} />
      <SelectField name="onlineReady" label="Produk bisa dipasarkan secara online" internal options={opsi(ONLINE_READY_LABEL)} />
      <TextField name="establishedYear" label="Tahun mulai usaha" number="decimal" placeholder="2019" />
      <SelectField name="businessStatus" label="Status usaha" options={opsi(BUSINESS_STATUS_LABEL)} />
      <AreaField name="description" label="Deskripsi usaha" hint="Apa yang dijual, keunikan, dan siapa pelanggannya" rows={4} className="sm:col-span-2" />
      <div className="sm:col-span-2"><TypedImages type="MAIN" max={1} /></div>
    </div>
  )
}

function LegalStep() {
  const { watch } = useFormContext<Values>()
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <p className="text-sm text-muted-foreground sm:col-span-2">NIB tidak wajib. Website ini hanya mencatat statusnya dan tidak menerbitkan NIB. Bila pemilik ingin dibantu, centang pendampingan NIB di langkah Kebutuhan.</p>
      <SelectField name="nibStatus" label="NIB" options={opsi(LEGAL_LABEL)} />
      {watch("nibStatus") === "OWNED" ? <TextField name="nibNumber" label="Nomor NIB" internal inputMode="numeric" maxLength={13} hint="13 angka, boleh dikosongkan" /> : <span className="max-sm:hidden" />}
      <SelectField name="halalStatus" label="Sertifikat halal" options={opsi(LEGAL_LABEL)} />
      <SelectField name="permitStatus" label="PIRT atau izin lain yang relevan" options={opsi(LEGAL_LABEL)} />
      <TextField name="otherCertification" label="Sertifikasi lain" internal className="sm:col-span-2" />
    </div>
  )
}

function ProductStep() {
  const { control, watch } = useFormContext<Values>()
  const { fields, append, remove } = useFieldArray({ control, name: "products", keyName: "rowKey" })
  return (
    <div className="flex flex-col gap-4">
      {!fields.length && <p className="text-sm text-muted-foreground">Belum ada produk. Satu UMKM boleh punya banyak produk atau jasa.</p>}
      {fields.map((f, i) => (
        <details key={f.rowKey} open={i === fields.length - 1} className="rounded-lg border bg-card">
          <summary className="flex min-h-14 cursor-pointer items-center px-4 font-semibold">{i + 1}. {watch(`products.${i}.name`) || "Produk baru"}</summary>
          <div className="border-t p-4">
            <ProductFields prefix={`products.${i}.`} />
            <Button type="button" variant="ghost" size="lg" className="mt-3 text-destructive" onClick={() => { if (confirm("Hapus produk ini?")) remove(i) }}><Trash2 />Hapus produk</Button>
          </div>
        </details>
      ))}
      <Button type="button" size="xl" variant="outline" onClick={() => append(emptyProduct(), { shouldFocus: false })}><Plus />Tambah produk</Button>
    </div>
  )
}

function OrderStep() {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="whatsapp" label="Nomor WhatsApp bisnis" type="tel" placeholder="0812..." hint="Tampil ke publik hanya bila disetujui di langkah Persetujuan" />
        <TextField name="altPhone" label="Nomor telepon alternatif" internal type="tel" />
        <CheckField name="acceptsOnline" label="Menerima pesanan online" />
        <CheckField name="acceptsWalkIn" label="Menerima pembelian langsung" />
        <CheckField name="hasDelivery" label="Tersedia layanan antar" />
        <CheckField name="hasPickup" label="Bisa diambil langsung" />
        <TextField name="deliveryArea" label="Area pengiriman" className="sm:col-span-2" />
        <div className="grid grid-cols-2 gap-3 sm:col-span-2">
          <TextField name="openTime" label="Jam buka" type="time" />
          <TextField name="closeTime" label="Jam tutup" type="time" />
        </div>
      </div>
      <MultiCheck rapat semua="Setiap hari" name="openDays" label="Hari operasional" options={sama(DAYS)} />
      <MultiCheck rapat name="paymentMethods" label="Metode pembayaran yang diterima" options={sama(PAYMENTS)} />
    </div>
  )
}

function TypedImages({ type, hint, max }: { type: keyof typeof IMAGE_TYPE_LABEL; hint?: string; max?: number }) {
  const { watch, setValue, getValues } = useFormContext<Values>()
  return (
    <ImageUpload
      label={IMAGE_TYPE_LABEL[type]} hint={hint} max={max} value={watch("images").filter((i) => i.imageType === type)}
      onChange={(ubah) => {
        const semua = getValues("images")
        setValue("images", [
          ...semua.filter((i) => i.imageType !== type),
          ...ubah(semua.filter((i) => i.imageType === type)).map((i) => ({ ...i, imageType: type })),
        ], { shouldDirty: true })
      }}
    />
  )
}
