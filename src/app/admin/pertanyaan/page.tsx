import { ArrowDown, ArrowUp, EyeOff, Pencil, Plus, Trash2 } from "lucide-react"
import { deleteFormStep, deleteQuestion, moveFormStep, moveQuestion } from "@/actions/survey"
import { ActionButton } from "@/components/admin/action-button"
import { PageHeader } from "@/components/admin/page-header"
import { FormStepDialog, QuestionDialog } from "@/components/admin/question-dialog"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { BISA_DISEMBUNYIKAN, type KunciBawaan } from "@/lib/form-steps"
import { QUESTION_TYPE_LABEL } from "@/lib/labels"
import { prisma } from "@/lib/prisma"
import { ISIAN_BAWAAN } from "@/lib/survey-fields"
import { langkahForm } from "@/services/survei"

export default async function Page() {
  await requireUser("survey.manage")
  const [rows, categories, steps] = await Promise.all([
    prisma.surveyQuestion.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], include: { _count: { select: { answers: true } } } }),
    prisma.category.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    langkahForm(),
  ])
  const nama = new Map(categories.map((k) => [k.id, k.name]))
  const survei = steps.find((s) => s.key === "SURVEI")!.id
  // Sama dengan formulir: pertanyaan tanpa langkah (atau langkahnya sudah tidak ada) ikut langkah Survei.
  const dikenal = new Set(steps.map((s) => s.id))
  const milik = (q: (typeof rows)[number]) => (q.stepId && dikenal.has(q.stepId) ? q.stepId : survei)
  type Baris = (typeof rows)[number]

  const daftar = (isi: Baris[]) => (
    <ol className="divide-y rounded-xl border bg-card">
      {isi.map((q, i) => (
        <li key={q.id} className="flex flex-wrap items-start gap-3 p-4 text-sm">
          <span className="w-6 pt-0.5 text-muted-foreground tabular-nums">{i + 1}</span>
          <div className="min-w-0 flex-1 basis-60">
            <p className="font-semibold">{q.label}{!q.isActive && <span className="ml-2 font-normal text-muted-foreground">(nonaktif)</span>}</p>
            <p className="text-muted-foreground">
              {QUESTION_TYPE_LABEL[q.type]}{q.required ? ", wajib" : ""}, {q.categoryIds.length ? q.categoryIds.map((id) => nama.get(id) ?? "kategori nonaktif").join(", ") : "semua kategori usaha"}, {q._count.answers} jawaban
            </p>
            {q.options.length > 0 && <p className="text-muted-foreground">Pilihan: {q.options.join(", ")}</p>}
          </div>
          <div className="flex flex-wrap gap-1">
            <ActionButton variant="ghost" size="icon-lg" aria-label={`Naikkan ${q.label}`} disabled={i === 0} action={moveQuestion.bind(null, q.id, -1)} success="Urutan diubah."><ArrowUp /></ActionButton>
            <ActionButton variant="ghost" size="icon-lg" aria-label={`Turunkan ${q.label}`} disabled={i === isi.length - 1} action={moveQuestion.bind(null, q.id, 1)} success="Urutan diubah."><ArrowDown /></ActionButton>
            <QuestionDialog categories={categories} steps={steps} terkunci={q._count.answers > 0} value={{ id: q.id, label: q.label, hint: q.hint ?? "", type: q.type, options: q.options, required: q.required, categoryIds: q.categoryIds, isActive: q.isActive, stepId: milik(q) }}>
              <Button variant="outline" aria-label={`Edit ${q.label}`}><Pencil />Edit</Button>
            </QuestionDialog>
            {q._count.answers === 0 && <ActionButton variant="ghost" className="text-destructive" aria-label={`Hapus ${q.label}`} action={deleteQuestion.bind(null, q.id)} success="Pertanyaan dihapus." confirm={{ title: "Hapus pertanyaan", text: "Pertanyaan ini belum punya jawaban dan akan dihapus permanen." }}><Trash2 />Hapus</ActionButton>}
          </div>
        </li>
      ))}
    </ol>
  )
  const bawaan = (isian: string[], tersembunyi = false) => (
    <details className="mb-4 rounded-lg bg-muted/50 px-4 text-sm" open={false}>
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-navy">
        Isian bawaan ({isian.length}){tersembunyi && <span className="ml-2 inline-flex items-center gap-1 font-normal text-muted-foreground"><EyeOff className="size-4" aria-hidden />disembunyikan</span>}
      </summary>
      <ul className="list-disc pb-4 pl-5 text-muted-foreground sm:columns-2">{isian.map((x) => <li key={x}>{x}</li>)}</ul>
    </details>
  )

  return (
    <>
      <PageHeader title="Pertanyaan survei" text="Atur langkah formulir pendataan dan pertanyaan di setiap langkah. Berlaku di HP (termasuk offline) dan di komputer.">
        <FormStepDialog><Button size="lg" variant="outline"><Plus />Tambah langkah</Button></FormStepDialog>
        <QuestionDialog categories={categories} steps={steps}><Button size="lg"><Plus />Tambah pertanyaan</Button></QuestionDialog>
      </PageHeader>
      <p className="mb-6 max-w-[75ch] text-sm text-muted-foreground">
        Langkah bawaan berisi isian inti yang dipakai katalog, peta, laporan, dan ekspor, jadi bisa diganti nama dan digeser tetapi tidak dihapus. Langkah buatan admin hanya tampil bila punya pertanyaan aktif. Jawaban pertanyaan buatan admin bersifat internal.
      </p>

      <ol className="flex flex-col gap-5">
        {steps.map((s, i) => {
          const isi = rows.filter((q) => milik(q) === s.id)
          const kunci = s.key as KunciBawaan | null
          return (
            <li key={s.id} className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
              <section aria-label={`Langkah ${s.name}`}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-navy">
                    <span className="mr-2 text-muted-foreground tabular-nums">{i + 1}</span>{s.name}
                    <span className="ml-2 text-sm font-normal text-muted-foreground">{kunci ? "bawaan" : "buatan admin"}</span>
                  </h2>
                  <div className="flex flex-wrap gap-1">
                    <ActionButton variant="ghost" size="icon-lg" aria-label={`Naikkan langkah ${s.name}`} disabled={i === 0} action={moveFormStep.bind(null, s.id, -1)} success="Urutan langkah diubah."><ArrowUp /></ActionButton>
                    <ActionButton variant="ghost" size="icon-lg" aria-label={`Turunkan langkah ${s.name}`} disabled={i === steps.length - 1} action={moveFormStep.bind(null, s.id, 1)} success="Urutan langkah diubah."><ArrowDown /></ActionButton>
                    <FormStepDialog value={{ id: s.id, name: s.name, hidden: s.hidden }} bisaSembunyi={!!kunci && BISA_DISEMBUNYIKAN.includes(kunci)}>
                      <Button variant="ghost" aria-label={`Ubah langkah ${s.name}`}><Pencil />Ubah</Button>
                    </FormStepDialog>
                    {!kunci && <ActionButton variant="ghost" className="text-destructive" aria-label={`Hapus langkah ${s.name}`} action={deleteFormStep.bind(null, s.id)} success="Langkah dihapus." confirm={{ title: "Hapus langkah", text: "Pertanyaan di dalamnya tidak terhapus, hanya pindah ke langkah Survei." }}><Trash2 />Hapus</ActionButton>}
                  </div>
                </div>
                {kunci && bawaan(ISIAN_BAWAAN[kunci], s.hidden)}
                {isi.length ? daftar(isi)
                  : <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">{kunci ? "Belum ada pertanyaan tambahan di langkah ini." : "Belum ada pertanyaan. Langkah ini belum tampil di formulir sampai diisi pertanyaan aktif."}</p>}
              </section>
            </li>
          )
        })}
        {[["Persetujuan", ISIAN_BAWAAN.PERSETUJUAN], ["Tinjau", ["Ringkasan isian dan daftar yang belum lengkap sebelum dikirim"]]].map(([n, isian], i) => (
          <li key={n as string} className="min-w-0 rounded-xl border border-dashed bg-card p-4 sm:p-5">
            <h2 className="mb-3 text-lg font-extrabold text-navy">
              <span className="mr-2 text-muted-foreground tabular-nums">{steps.length + i + 1}</span>{n}
              <span className="ml-2 text-sm font-normal text-muted-foreground">selalu di akhir</span>
            </h2>
            {bawaan(isian as string[])}
          </li>
        ))}
      </ol>
    </>
  )
}
