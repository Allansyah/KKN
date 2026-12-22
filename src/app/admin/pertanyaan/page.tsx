import { ArrowDown, ArrowUp, FolderPlus, Pencil, Plus, Trash2 } from "lucide-react"
import { deleteQuestion, deleteQuestionGroup, moveQuestion, moveQuestionGroup } from "@/actions/survey"
import { ActionButton } from "@/components/admin/action-button"
import { PageHeader, Panel } from "@/components/admin/page-header"
import { QuestionDialog, QuestionGroupDialog } from "@/components/admin/question-dialog"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { QUESTION_TYPE_LABEL } from "@/lib/labels"
import { prisma } from "@/lib/prisma"
import { ISIAN_BAWAAN } from "@/lib/survey-fields"

export default async function Page() {
  await requireUser("survey.manage")
  const [rows, categories, groups] = await Promise.all([
    prisma.surveyQuestion.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], include: { _count: { select: { answers: true } } } }),
    prisma.category.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.questionGroup.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true, name: true } }),
  ])
  const nama = new Map(categories.map((k) => [k.id, k.name]))
  type Baris = (typeof rows)[number]
  // Kategori pertanyaan dulu sesuai urutan, lalu pertanyaan tanpa kategori. Sama dengan urutan di formulir.
  const bagian: { grup: (typeof groups)[number] | null; isi: Baris[] }[] = [
    ...groups.map((g) => ({ grup: g, isi: rows.filter((q) => q.groupId === g.id) })),
    { grup: null, isi: rows.filter((q) => !q.groupId) },
  ]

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
            <QuestionDialog categories={categories} groups={groups} terkunci={q._count.answers > 0} value={{ id: q.id, label: q.label, hint: q.hint ?? "", type: q.type, options: q.options, required: q.required, categoryIds: q.categoryIds, isActive: q.isActive, groupId: q.groupId }}>
              <Button variant="outline" aria-label={`Edit ${q.label}`}><Pencil />Edit</Button>
            </QuestionDialog>
            {q._count.answers === 0 && <ActionButton variant="ghost" className="text-destructive" aria-label={`Hapus ${q.label}`} action={deleteQuestion.bind(null, q.id)} success="Pertanyaan dihapus." confirm={{ title: "Hapus pertanyaan", text: "Pertanyaan ini belum punya jawaban dan akan dihapus permanen." }}><Trash2 />Hapus</ActionButton>}
          </div>
        </li>
      ))}
    </ol>
  )

  return (
    <>
      <PageHeader title="Pertanyaan survei" text="Semua isian formulir pendataan: pertanyaan buatan admin yang bisa diubah, dan isian bawaan yang tetap.">
        <QuestionGroupDialog><Button size="lg" variant="outline"><FolderPlus />Kategori pertanyaan</Button></QuestionGroupDialog>
        <QuestionDialog categories={categories} groups={groups}><Button size="lg"><Plus />Tambah pertanyaan</Button></QuestionDialog>
      </PageHeader>

      <div className="flex flex-col gap-6">
        <Panel title="Pertanyaan buatan admin">
          <p className="mb-5 max-w-[70ch] text-sm text-muted-foreground">Tampil di langkah Survei, dikelompokkan per kategori pertanyaan sesuai urutan di bawah. Tetap muncul saat petugas offline setelah membuka aplikasi sekali. Jawabannya internal.</p>
          <div className="flex flex-col gap-7">
            {bagian.filter((b) => b.grup || b.isi.length || !groups.length).map((b, gi) => (
              <section key={b.grup?.id ?? "lainnya"} aria-label={b.grup?.name ?? "Pertanyaan lainnya"}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-extrabold text-navy">{b.grup?.name ?? (groups.length ? "Pertanyaan lainnya" : "Belum dikelompokkan")} <span className="font-normal text-muted-foreground">({b.isi.length})</span></h3>
                  {b.grup && (
                    <div className="flex flex-wrap gap-1">
                      <ActionButton variant="ghost" size="icon-lg" aria-label={`Naikkan kategori ${b.grup.name}`} disabled={gi === 0} action={moveQuestionGroup.bind(null, b.grup.id, -1)} success="Urutan diubah."><ArrowUp /></ActionButton>
                      <ActionButton variant="ghost" size="icon-lg" aria-label={`Turunkan kategori ${b.grup.name}`} disabled={gi === groups.length - 1} action={moveQuestionGroup.bind(null, b.grup.id, 1)} success="Urutan diubah."><ArrowDown /></ActionButton>
                      <QuestionGroupDialog value={{ id: b.grup.id, name: b.grup.name }}><Button variant="ghost" aria-label={`Ubah nama kategori ${b.grup.name}`}><Pencil />Ubah</Button></QuestionGroupDialog>
                      <ActionButton variant="ghost" className="text-destructive" aria-label={`Hapus kategori ${b.grup.name}`} action={deleteQuestionGroup.bind(null, b.grup.id)} success="Kategori dihapus." confirm={{ title: "Hapus kategori pertanyaan", text: "Pertanyaan di dalamnya tidak terhapus, hanya pindah ke Pertanyaan lainnya." }}><Trash2 />Hapus</ActionButton>
                    </div>
                  )}
                </div>
                {b.isi.length ? daftar(b.isi) : <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">{b.grup ? "Belum ada pertanyaan di kategori ini. Pilih kategori ini saat menambah atau mengedit pertanyaan." : "Belum ada pertanyaan tambahan."}</p>}
              </section>
            ))}
          </div>
        </Panel>

        <Panel title="Isian bawaan formulir">
          <p className="mb-5 max-w-[70ch] text-sm text-muted-foreground">Isian ini selalu ada karena dipakai katalog, peta, laporan, dan ekspor, jadi tidak diubah dari sini. Bila butuh pertanyaan lain, tambahkan sebagai pertanyaan buatan admin.</p>
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
            {ISIAN_BAWAAN.map((l, i) => (
              <section key={l.langkah} className="min-w-0">
                <h3 className="font-extrabold text-navy">Langkah {i + 1}: {l.langkah}</h3>
                <ul className="mt-2 list-disc pl-5 text-sm text-muted-foreground">
                  {l.isian.map((x) => <li key={x}>{x}</li>)}
                </ul>
              </section>
            ))}
          </div>
        </Panel>
      </div>
    </>
  )
}
