import Link from "next/link"
import { ArrowDown, ArrowUp, ArchiveRestore, Eye, EyeOff, Lock, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react"
import { deleteFormStep, deleteQuestion, moveFormStep, moveQuestion, purgeQuestion, resetFormulir, restoreQuestion, setQuestionActive } from "@/features/survei/pertanyaan.actions"
import { ActionButton } from "@/components/admin/action-button"
import { PageHeader } from "@/components/admin/page-header"
import { FormStepDialog, QuestionDialog } from "@/features/survei/components/question-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { can } from "@/lib/permissions"
import { SISTEM } from "@/features/survei/form-fields"
import { CONSENT_TEXT, QUESTION_TYPE_LABEL } from "@/lib/labels"
import { prisma } from "@/lib/prisma"
import { langkahForm, PILIH_Q, seedFormulir } from "@/features/survei/survei.service"
import { QuestionDirectory } from "./question-directory"
import { QuestionEditor } from "./question-editor"
import "./questions.css"
import { flat, type SearchParams } from "@/lib/search-params"

/** Langkah tetap di akhir formulir, tidak bisa diatur dari halaman ini. */
const AKHIR = [
  { id: "persetujuan", name: "Persetujuan" },
  { id: "tinjau", name: "Tinjau" },
] as const

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser("survey.manage")
  await seedFormulir()
  const f = await flat(searchParams)
  const [rows, sampah, categories, steps] = await Promise.all([
    prisma.surveyQuestion.findMany({ where: { deletedAt: null }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { ...PILIH_Q, _count: { select: { answers: true } } } }),
    prisma.surveyQuestion.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" }, select: { id: true, label: true, type: true, deletedAt: true, _count: { select: { answers: true } } } }),
    prisma.category.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    langkahForm(),
  ])
  if (!f.langkah && f.kelola !== "1") {
    const scales = await prisma.businessScale.findMany({
      where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }], select: { id: true, name: true, description: true },
    })
    return <QuestionDirectory questions={rows} steps={steps} categories={categories} scales={scales} />
  }
  const nama = new Map(categories.map((k) => [k.id, k.name]))
  const survei = steps.find((s) => s.key === "SURVEI")!.id
  // Sama dengan formulir: pertanyaan tanpa langkah (atau langkahnya sudah tidak ada) ikut langkah Survei.
  const dikenal = new Set(steps.map((s) => s.id))
  type Baris = (typeof rows)[number]
  const milik = (q: Baris) => (q.stepId && dikenal.has(q.stepId) ? q.stepId : survei)
  const isiLangkah = (id: string) => rows.filter((q) => milik(q) === id)

  const lihatSampah = f.langkah === "sampah"
  const akhir = AKHIR.find((a) => a.id === f.langkah)
  const dipilih = akhir || lihatSampah ? null : steps.find((s) => s.id === f.langkah) ?? steps[0]
  const superAdmin = can(user, "settings.manage")
  const urutan = dipilih ? steps.indexOf(dipilih) : -1
  const total = steps.length + AKHIR.length
  const tautan = (id: string) => `/admin/pertanyaan?langkah=${id}`

  const baris = (q: Baris, i: number, daftar: Baris[]) => {
    const s = q.systemKey ? SISTEM.get(q.systemKey) : undefined
    const sembunyi = !q.isActive
    return (
      <li key={q.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5">
        {!sembunyi && <span className="grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-sm font-bold text-navy tabular-nums">{i + 1}</span>}
        <div className="min-w-0 flex-1 basis-64">
          <p className={`font-semibold ${sembunyi ? "text-muted-foreground" : "text-foreground"}`}>{q.label}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            <span className="mr-1">{s ? s.jenis : QUESTION_TYPE_LABEL[q.type]}</span>
            {q.required && <Badge>Wajib</Badge>}
            {!s && <Badge variant="outline">Pertanyaan tambahan</Badge>}
            {s?.kunci && <Badge variant="secondary"><Lock aria-hidden />Selalu tampil</Badge>}
            {!s && q.categoryIds.length > 0 && <Badge variant="outline">Hanya {q.categoryIds.map((id) => nama.get(id) ?? "kategori nonaktif").join(", ")}</Badge>}
            {!s && q._count.answers > 0 && <Badge variant="outline">{q._count.answers} jawaban</Badge>}
          </div>
          {q.options.length > 0 && <p className="mt-1 text-sm text-muted-foreground">Pilihan: {q.options.join(", ")}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {!sembunyi && (
            <>
              <ActionButton variant="ghost" size="icon-lg" aria-label={`Naikkan ${q.label}`} title="Geser ke atas" disabled={i === 0} action={moveQuestion.bind(null, q.id, -1)} success="Urutan diubah."><ArrowUp /></ActionButton>
              <ActionButton variant="ghost" size="icon-lg" aria-label={`Turunkan ${q.label}`} title="Geser ke bawah" disabled={i === daftar.length - 1} action={moveQuestion.bind(null, q.id, 1)} success="Urutan diubah."><ArrowDown /></ActionButton>
            </>
          )}
          <QuestionEditor question={q} stepId={milik(q)} categories={categories} steps={steps}>
            <Button variant="outline" aria-label={`Ubah ${q.label}`}><Pencil />Ubah</Button>
          </QuestionEditor>
          {sembunyi
            ? <ActionButton variant="outline" aria-label={`Pulihkan ${q.label}`} action={setQuestionActive.bind(null, q.id, true)} success="Isian tampil lagi di formulir."><Eye />Pulihkan</ActionButton>
            : !s?.kunci && (
              <ActionButton variant="ghost" aria-label={`Sembunyikan ${q.label}`} action={setQuestionActive.bind(null, q.id, false)} success="Isian disembunyikan. Datanya tetap tersimpan."
                confirm={{ title: "Sembunyikan isian", text: `"${q.label}" hilang dari formulir HP dan komputer, tetapi data yang sudah terkumpul tetap tersimpan dan bisa dipulihkan kapan saja.${s?.dampak ? ` ${s.dampak}` : ""}` }}>
                <EyeOff />Sembunyikan
              </ActionButton>
            )}
          {!s && (q._count.answers === 0
            ? <ActionButton variant="ghost" className="text-destructive" aria-label={`Hapus ${q.label}`} action={deleteQuestion.bind(null, q.id)} success="Pertanyaan dihapus." confirm={{ title: "Hapus pertanyaan", text: "Pertanyaan ini belum punya jawaban dan akan dihapus permanen." }}><Trash2 />Hapus</ActionButton>
            : <ActionButton variant="ghost" className="text-destructive" aria-label={`Hapus ${q.label}`} action={deleteQuestion.bind(null, q.id)} success="Pertanyaan dipindah ke tempat sampah. Jawabannya tetap tersimpan."
                confirm={{ title: "Pindahkan ke tempat sampah", text: `"${q.label}" hilang dari formulir dan daftar ini. ${q._count.answers} jawaban yang sudah terkumpul tetap tersimpan, dan pertanyaan bisa dipulihkan dari Tempat sampah.` }}><Trash2 />Hapus</ActionButton>)}
        </div>
      </li>
    )
  }

  const isiTerpilih = dipilih ? isiLangkah(dipilih.id) : []
  const tampil = isiTerpilih.filter((q) => q.isActive)
  const tersembunyi = isiTerpilih.filter((q) => !q.isActive)
  const tautanKelas = (ini: boolean) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring ${ini ? "bg-accent font-bold text-navy" : ""}`

  return (
    <>
      <PageHeader title="Kelola bagian dan urutan" text="Atur urutan bagian, pindahkan pertanyaan, atau sembunyikan isian dari formulir petugas.">
        <Button asChild size="lg" variant="outline"><Link href="/admin/pertanyaan">Kembali ke daftar pertanyaan</Link></Button>
        <FormStepDialog><Button size="lg" variant="outline"><Plus />Tambah langkah</Button></FormStepDialog>
        <QuestionDialog categories={categories} steps={steps} stepId={dipilih?.id}><Button size="lg"><Plus />Tambah pertanyaan</Button></QuestionDialog>
      </PageHeader>

      <ul aria-label="Arti tombol" className="mb-7 grid gap-px overflow-hidden rounded-xl border bg-border text-sm sm:grid-cols-3">
        {[
          { ikon: Pencil, judul: "Ubah", teks: "Ganti tulisan, petunjuk, atau wajib tidaknya, atau pindahkan ke langkah lain." },
          { ikon: EyeOff, judul: "Sembunyikan", teks: "Tidak muncul di formulir. Data yang sudah terkumpul tetap aman dan bisa dipulihkan." },
          { ikon: Trash2, judul: "Hapus", teks: "Untuk pertanyaan tambahan. Yang sudah dijawab masuk tempat sampah dulu, jawabannya tetap aman." },
        ].map(({ ikon: Ikon, judul, teks }) => (
          <li key={judul} className="flex gap-3 bg-card p-4">
            <Ikon className="mt-0.5 size-4 shrink-0 text-biru" aria-hidden />
            <p><span className="font-semibold text-foreground">{judul}</span><span className="block text-muted-foreground">{teks}</span></p>
          </li>
        ))}
      </ul>

      <div className="grid gap-6 xl:grid-cols-[17rem_minmax(0,1fr)] xl:items-start">
        <nav aria-label="Langkah formulir" className="min-w-0 xl:sticky xl:top-6">
          <p className="mb-2 text-sm font-semibold text-muted-foreground">Langkah formulir</p>
          <ol className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-2 xl:mx-0 xl:flex-col xl:overflow-visible xl:px-0 xl:pb-0">
            {steps.map((s, i) => {
              const isi = isiLangkah(s.id)
              const aktif = isi.filter((q) => q.isActive).length
              const sembunyi = isi.length - aktif
              const ini = s.id === dipilih?.id
              return (
                <li key={s.id} className="shrink-0">
                  <Link href={tautan(s.id)} aria-current={ini ? "page" : undefined} className={tautanKelas(ini)}>
                    <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums ${ini ? "bg-navy text-white" : "bg-secondary text-navy"}`}>{i + 1}</span>
                    <span className="min-w-0">
                      <span className="block whitespace-nowrap xl:whitespace-normal">{s.name}</span>
                      <span className="block text-xs font-normal whitespace-nowrap text-muted-foreground">
                        {aktif ? `${aktif} pertanyaan` : "Kosong, belum tampil"}{sembunyi > 0 && `, ${sembunyi} disembunyikan`}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
            {AKHIR.map((a, i) => {
              const ini = a.id === akhir?.id
              return (
                <li key={a.id} className="shrink-0">
                  <Link href={tautan(a.id)} aria-current={ini ? "page" : undefined} className={`${tautanKelas(ini)} ${ini ? "" : "text-muted-foreground"}`}>
                    <span className="grid size-6 shrink-0 place-items-center rounded-full border border-dashed border-current text-xs font-bold tabular-nums">{steps.length + i + 1}</span>
                    <span className="min-w-0">
                      <span className="block whitespace-nowrap">{a.name}</span>
                      <span className="flex items-center gap-1 text-xs font-normal whitespace-nowrap"><Lock className="size-3" aria-hidden />Selalu di akhir</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ol>
          <Link href={tautan("sampah")} aria-current={lihatSampah ? "page" : undefined} className={`${tautanKelas(lihatSampah)} mt-3 ${lihatSampah ? "" : "text-muted-foreground"}`}>
            <Trash2 className="size-4 shrink-0" aria-hidden />Tempat sampah{sampah.length > 0 && <Badge variant="secondary" className="ml-auto">{sampah.length}</Badge>}
          </Link>
          <div className="mt-5 hidden border-t pt-4 xl:block"><ResetFormulir /></div>
        </nav>

        <div className="min-w-0">
          {dipilih && (
            <section aria-label={`Langkah ${dipilih.name}`} className="rounded-xl border bg-card">
              <header className="flex flex-wrap items-start justify-between gap-3 border-b p-4 sm:p-5">
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">Langkah {urutan + 1} dari {total}</p>
                  <h2 className="mt-0.5 flex flex-wrap items-center gap-2 text-xl font-extrabold text-navy">
                    {dipilih.name}
                    <Badge variant="secondary">{dipilih.key ? "Bawaan" : "Buatan admin"}</Badge>
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <ActionButton variant="ghost" size="icon-lg" aria-label={`Naikkan langkah ${dipilih.name}`} title="Geser langkah ke atas" disabled={urutan === 0} action={moveFormStep.bind(null, dipilih.id, -1)} success="Urutan langkah diubah."><ArrowUp /></ActionButton>
                  <ActionButton variant="ghost" size="icon-lg" aria-label={`Turunkan langkah ${dipilih.name}`} title="Geser langkah ke bawah" disabled={urutan === steps.length - 1} action={moveFormStep.bind(null, dipilih.id, 1)} success="Urutan langkah diubah."><ArrowDown /></ActionButton>
                  <FormStepDialog value={{ id: dipilih.id, name: dipilih.name }}><Button variant="outline" aria-label={`Ubah langkah ${dipilih.name}`}><Pencil />Ganti nama</Button></FormStepDialog>
                  {!dipilih.key && <ActionButton variant="ghost" className="text-destructive" aria-label={`Hapus langkah ${dipilih.name}`} action={deleteFormStep.bind(null, dipilih.id)} success="Langkah dihapus." confirm={{ title: "Hapus langkah", text: "Pertanyaan buatan admin di dalamnya tidak terhapus, hanya pindah ke langkah Survei." }}><Trash2 />Hapus langkah</ActionButton>}
                </div>
              </header>

              {tampil.length
                ? <ol aria-label="Pertanyaan yang tampil" className="divide-y">{tampil.map((q, i) => baris(q, i, tampil))}</ol>
                : <p className="p-5 text-sm text-muted-foreground">Langkah ini belum tampil di formulir karena belum ada pertanyaan yang aktif. Tambahkan pertanyaan, atau pindahkan isian dari langkah lain lewat tombol Ubah.</p>}

              <div className="border-t p-4 sm:px-5">
                <QuestionDialog categories={categories} steps={steps} stepId={dipilih.id}>
                  <Button variant="outline" className="w-full border-dashed"><Plus />Tambah pertanyaan di langkah {dipilih.name}</Button>
                </QuestionDialog>
              </div>

              {tersembunyi.length > 0 && (
                <div className="rounded-b-xl border-t bg-muted/40">
                  <div className="px-4 pt-4 sm:px-5">
                    <h3 className="flex items-center gap-2 font-bold text-navy"><EyeOff className="size-4" aria-hidden />Disembunyikan ({tersembunyi.length})</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Tidak muncul di formulir. Data yang sudah terkumpul tetap tersimpan.</p>
                  </div>
                  <ul aria-label="Pertanyaan yang disembunyikan" className="divide-y">{tersembunyi.map((q, i) => baris(q, i, tersembunyi))}</ul>
                </div>
              )}
            </section>
          )}

          {lihatSampah && (
            <section aria-label="Tempat sampah" className="rounded-xl border bg-card">
              <header className="border-b p-4 sm:p-5">
                <h2 className="flex items-center gap-2 text-xl font-extrabold text-navy"><Trash2 className="size-5" aria-hidden />Tempat sampah</h2>
                <p className="mt-1 max-w-[65ch] text-sm text-muted-foreground">Pertanyaan tambahan yang dihapus padahal sudah punya jawaban. Tidak muncul di formulir, tetapi jawabannya masih tersimpan dan tetap ada di ekspor data. {superAdmin ? "Hapus permanen menghapus pertanyaan beserta semua jawabannya." : "Hanya super admin yang bisa menghapus permanen."}</p>
              </header>
              {sampah.length ? (
                <ul aria-label="Pertanyaan di tempat sampah" className="divide-y">
                  {sampah.map((q) => (
                    <li key={q.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5">
                      <div className="min-w-0 flex-1 basis-64">
                        <p className="font-semibold">{q.label}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{QUESTION_TYPE_LABEL[q.type]}, {q._count.answers} jawaban, dihapus {q.deletedAt!.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" })}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        <ActionButton variant="outline" aria-label={`Pulihkan ${q.label}`} action={restoreQuestion.bind(null, q.id)} success="Pertanyaan dipulihkan dalam keadaan disembunyikan. Tampilkan lagi dari langkahnya."><ArchiveRestore />Pulihkan</ActionButton>
                        {superAdmin && <ActionButton variant="ghost" className="text-destructive" aria-label={`Hapus permanen ${q.label}`} action={purgeQuestion.bind(null, q.id)} success="Pertanyaan dan jawabannya dihapus permanen."
                          confirm={{ title: "Hapus permanen", text: `"${q.label}" dan ${q._count.answers} jawabannya akan dihapus selamanya, termasuk foto jawaban. Tindakan ini tidak bisa dibatalkan.` }}><Trash2 />Hapus permanen</ActionButton>}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="p-5 text-sm text-muted-foreground">Tempat sampah kosong.</p>}
            </section>
          )}

          {akhir?.id === "persetujuan" && (
            <section aria-label="Langkah Persetujuan" className="rounded-xl border bg-card p-5">
              <p className="text-sm text-muted-foreground">Langkah {steps.length + 1} dari {total}</p>
              <h2 className="mt-0.5 flex items-center gap-2 text-xl font-extrabold text-navy">Persetujuan<Badge variant="secondary"><Lock aria-hidden />Terkunci</Badge></h2>
              <p className="mt-3 max-w-[65ch] text-sm text-muted-foreground">Langkah ini selalu ada di akhir dan tidak bisa diubah, karena menjadi dasar izin menampilkan data pemilik di website. Pemilik usaha memilih sendiri persetujuan berikut:</p>
              <ul className="mt-4 flex flex-col gap-2 text-sm">{Object.values(CONSENT_TEXT).map((x) => <li key={x} className="rounded-lg border px-3 py-2">{x}</li>)}</ul>
            </section>
          )}
          {akhir?.id === "tinjau" && (
            <section aria-label="Langkah Tinjau" className="rounded-xl border bg-card p-5">
              <p className="text-sm text-muted-foreground">Langkah {total} dari {total}</p>
              <h2 className="mt-0.5 flex items-center gap-2 text-xl font-extrabold text-navy">Tinjau<Badge variant="secondary"><Lock aria-hidden />Otomatis</Badge></h2>
              <p className="mt-3 max-w-[65ch] text-sm text-muted-foreground">Ringkasan semua isian dan daftar yang belum lengkap, ditampilkan sebelum data dikirim. Isinya mengikuti pertanyaan di langkah lain, jadi tidak perlu diatur.</p>
            </section>
          )}

          <div className="mt-6 border-t pt-4 xl:hidden"><ResetFormulir /></div>
        </div>
      </div>
    </>
  )
}

function ResetFormulir() {
  return (
    <>
      <p className="mb-2 text-xs text-muted-foreground">Pengaturan berantakan? Kembalikan isian bawaan ke pengaturan awal. Pertanyaan tambahan dan data UMKM tidak berubah.</p>
      <ActionButton variant="ghost" size="sm" action={resetFormulir} success="Formulir dikembalikan ke bawaan."
        confirm={{ title: "Kembalikan ke bawaan", text: "Label, petunjuk, wajib, urutan, dan langkah semua isian bawaan kembali seperti awal, dan isian yang disembunyikan tampil lagi. Pertanyaan dan langkah buatan admin tidak dihapus. Data UMKM tidak berubah." }}>
        <RotateCcw />Kembalikan ke bawaan
      </ActionButton>
    </>
  )
}
