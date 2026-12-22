import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react"
import { deleteFormStep, deleteQuestion, moveFormStep, moveQuestion, resetFormulir, setQuestionActive } from "@/actions/survey"
import { ActionButton } from "@/components/admin/action-button"
import { PageHeader } from "@/components/admin/page-header"
import { FormStepDialog, QuestionDialog, SystemFieldDialog } from "@/components/admin/question-dialog"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { SISTEM } from "@/lib/form-fields"
import { CONSENT_TEXT, QUESTION_TYPE_LABEL } from "@/lib/labels"
import { prisma } from "@/lib/prisma"
import { langkahForm, seedFormulir } from "@/services/survei"

export default async function Page() {
  await requireUser("survey.manage")
  await seedFormulir()
  const [rows, categories, steps] = await Promise.all([
    prisma.surveyQuestion.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], include: { _count: { select: { answers: true } } } }),
    prisma.category.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    langkahForm(),
  ])
  const nama = new Map(categories.map((k) => [k.id, k.name]))
  const survei = steps.find((s) => s.key === "SURVEI")!.id
  // Sama dengan formulir: pertanyaan tanpa langkah (atau langkahnya sudah tidak ada) ikut langkah Survei.
  const dikenal = new Set(steps.map((s) => s.id))
  type Baris = (typeof rows)[number]
  const milik = (q: Baris) => (q.stepId && dikenal.has(q.stepId) ? q.stepId : survei)

  const item = (q: Baris, i: number, isi: Baris[]) => {
    const f = q.systemKey ? SISTEM.get(q.systemKey) : undefined
    const sembunyi = !q.isActive
    return (
      <li key={q.id} className={`flex flex-wrap items-start gap-3 p-4 text-sm ${sembunyi ? "bg-muted/40" : ""}`}>
        <span className="w-6 pt-0.5 text-muted-foreground tabular-nums">{i + 1}</span>
        <div className="min-w-0 flex-1 basis-60">
          <p className={`font-semibold ${sembunyi ? "text-muted-foreground" : ""}`}>
            {q.label}
            {sembunyi && <span className="ml-2 inline-flex items-center gap-1 font-normal"><EyeOff className="size-3.5" aria-hidden />disembunyikan</span>}
          </p>
          <p className="text-muted-foreground">
            {f ? `Isian sistem, ${f.jenis.toLowerCase()}` : `Buatan admin, ${QUESTION_TYPE_LABEL[q.type].toLowerCase()}`}
            {q.required ? ", wajib" : ""}
            {f?.kunci ? ", terkunci" : ""}
            {!f && `, ${q.categoryIds.length ? q.categoryIds.map((id) => nama.get(id) ?? "kategori nonaktif").join(", ") : "semua kategori usaha"}, ${q._count.answers} jawaban`}
          </p>
          {q.options.length > 0 && <p className="text-muted-foreground">Pilihan: {q.options.join(", ")}</p>}
          {f?.dampak && <p className="text-muted-foreground">Bila disembunyikan: {f.dampak}</p>}
        </div>
        <div className="flex flex-wrap gap-1">
          <ActionButton variant="ghost" size="icon-lg" aria-label={`Naikkan ${q.label}`} disabled={i === 0} action={moveQuestion.bind(null, q.id, -1)} success="Urutan diubah."><ArrowUp /></ActionButton>
          <ActionButton variant="ghost" size="icon-lg" aria-label={`Turunkan ${q.label}`} disabled={i === isi.length - 1} action={moveQuestion.bind(null, q.id, 1)} success="Urutan diubah."><ArrowDown /></ActionButton>
          {f ? (
            <SystemFieldDialog steps={steps} bisaWajib={!!f.bisaWajib} value={{ id: q.id, label: q.label, hint: q.hint ?? "", stepId: milik(q), required: q.required }}>
              <Button variant="outline" aria-label={`Edit ${q.label}`}><Pencil />Edit</Button>
            </SystemFieldDialog>
          ) : (
            <QuestionDialog categories={categories} steps={steps} terkunci={q._count.answers > 0} value={{ id: q.id, label: q.label, hint: q.hint ?? "", type: q.type, options: q.options, required: q.required, categoryIds: q.categoryIds, isActive: q.isActive, stepId: milik(q) }}>
              <Button variant="outline" aria-label={`Edit ${q.label}`}><Pencil />Edit</Button>
            </QuestionDialog>
          )}
          {sembunyi
            ? <ActionButton variant="ghost" aria-label={`Pulihkan ${q.label}`} action={setQuestionActive.bind(null, q.id, true)} success="Isian tampil lagi di formulir."><Eye />Pulihkan</ActionButton>
            : !f?.kunci && (
              <ActionButton variant="ghost" aria-label={`Sembunyikan ${q.label}`} action={setQuestionActive.bind(null, q.id, false)} success="Isian disembunyikan. Datanya tetap tersimpan."
                confirm={{ title: "Sembunyikan isian", text: `"${q.label}" hilang dari formulir HP dan komputer, tetapi data yang sudah terkumpul tetap tersimpan dan bisa dipulihkan kapan saja.${f?.dampak ? ` ${f.dampak}` : ""}` }}>
                <EyeOff />Sembunyikan
              </ActionButton>
            )}
          {!f && q._count.answers === 0 && <ActionButton variant="ghost" className="text-destructive" aria-label={`Hapus ${q.label}`} action={deleteQuestion.bind(null, q.id)} success="Pertanyaan dihapus." confirm={{ title: "Hapus pertanyaan", text: "Pertanyaan ini belum punya jawaban dan akan dihapus permanen." }}><Trash2 />Hapus</ActionButton>}
        </div>
      </li>
    )
  }

  return (
    <>
      <PageHeader title="Pertanyaan survei" text="Semua isian formulir pendataan, berlaku di HP (termasuk offline) dan di komputer.">
        <ActionButton variant="ghost" size="lg" action={resetFormulir} success="Formulir dikembalikan ke bawaan."
          confirm={{ title: "Kembalikan ke bawaan", text: "Label, petunjuk, wajib, urutan, dan langkah semua isian sistem kembali seperti awal, dan isian yang disembunyikan tampil lagi. Pertanyaan dan langkah buatan admin tidak dihapus. Data UMKM tidak berubah." }}>
          <RotateCcw />Kembalikan ke bawaan
        </ActionButton>
        <FormStepDialog><Button size="lg" variant="outline"><Plus />Tambah langkah</Button></FormStepDialog>
        <QuestionDialog categories={categories} steps={steps}><Button size="lg"><Plus />Tambah pertanyaan</Button></QuestionDialog>
      </PageHeader>
      <p className="mb-6 max-w-[75ch] text-sm text-muted-foreground">
        Isian sistem menyimpan datanya di data UMKM yang dipakai katalog, peta, laporan, dan ekspor. Semuanya bisa diganti label, dipindah, diatur wajib, atau disembunyikan. Nama usaha dan kategori terkunci karena tanpa keduanya data tidak punya identitas. Menyembunyikan tidak menghapus data yang sudah terkumpul. Jawaban pertanyaan buatan admin bersifat internal.
      </p>

      <ol className="flex flex-col gap-5">
        {steps.map((s, i) => {
          const isi = rows.filter((q) => milik(q) === s.id)
          const aktif = isi.filter((q) => q.isActive).length
          return (
            <li key={s.id} className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
              <section aria-label={`Langkah ${s.name}`}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-navy">
                    <span className="mr-2 text-muted-foreground tabular-nums">{i + 1}</span>{s.name}
                    <span className="ml-2 text-sm font-normal text-muted-foreground">{s.key ? "bawaan" : "buatan admin"}{!aktif && ", tidak tampil karena kosong"}</span>
                  </h2>
                  <div className="flex flex-wrap gap-1">
                    <ActionButton variant="ghost" size="icon-lg" aria-label={`Naikkan langkah ${s.name}`} disabled={i === 0} action={moveFormStep.bind(null, s.id, -1)} success="Urutan langkah diubah."><ArrowUp /></ActionButton>
                    <ActionButton variant="ghost" size="icon-lg" aria-label={`Turunkan langkah ${s.name}`} disabled={i === steps.length - 1} action={moveFormStep.bind(null, s.id, 1)} success="Urutan langkah diubah."><ArrowDown /></ActionButton>
                    <FormStepDialog value={{ id: s.id, name: s.name }}><Button variant="ghost" aria-label={`Ubah langkah ${s.name}`}><Pencil />Ubah</Button></FormStepDialog>
                    {!s.key && <ActionButton variant="ghost" className="text-destructive" aria-label={`Hapus langkah ${s.name}`} action={deleteFormStep.bind(null, s.id)} success="Langkah dihapus." confirm={{ title: "Hapus langkah", text: "Pertanyaan buatan admin di dalamnya tidak terhapus, hanya pindah ke langkah Survei." }}><Trash2 />Hapus</ActionButton>}
                  </div>
                </div>
                {isi.length ? <ol className="divide-y rounded-xl border bg-card">{isi.map((q, n) => item(q, n, isi))}</ol>
                  : <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Belum ada isian. Langkah ini tidak tampil di formulir sampai ada isian aktif.</p>}
              </section>
            </li>
          )
        })}
        <li className="min-w-0 rounded-xl border border-dashed bg-card p-4 sm:p-5">
          <h2 className="mb-2 text-lg font-extrabold text-navy"><span className="mr-2 text-muted-foreground tabular-nums">{steps.length + 1}</span>Persetujuan<span className="ml-2 text-sm font-normal text-muted-foreground">selalu di akhir, terkunci</span></h2>
          <p className="mb-2 text-sm text-muted-foreground">Dasar izin menampilkan data pemilik di website, jadi tidak bisa diubah dari sini.</p>
          <ul className="list-disc pl-5 text-sm text-muted-foreground">{Object.values(CONSENT_TEXT).map((x) => <li key={x}>{x}</li>)}</ul>
        </li>
        <li className="min-w-0 rounded-xl border border-dashed bg-card p-4 sm:p-5">
          <h2 className="text-lg font-extrabold text-navy"><span className="mr-2 text-muted-foreground tabular-nums">{steps.length + 2}</span>Tinjau<span className="ml-2 text-sm font-normal text-muted-foreground">selalu di akhir</span></h2>
          <p className="mt-2 text-sm text-muted-foreground">Ringkasan isian dan daftar yang belum lengkap sebelum dikirim.</p>
        </li>
      </ol>
    </>
  )
}
