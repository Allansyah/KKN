"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize } from "@/lib/auth"
import { UserError } from "@/lib/errors"
import { QUESTION_TYPE_LABEL, keys } from "@/lib/labels"
import { BISA_DISEMBUNYIKAN } from "@/lib/form-steps"
import { prisma } from "@/lib/prisma"
import { langkahForm } from "@/services/survei"

const segar = () => revalidatePath("/admin", "layout")
const PILIHAN = ["SINGLE_CHOICE", "MULTI_CHOICE"]

const pertanyaanSchema = z.object({
  id: z.uuid().nullable(),
  label: z.string().trim().min(3, "Pertanyaan minimal 3 karakter").max(200),
  hint: z.string().trim().max(300),
  type: z.enum(keys(QUESTION_TYPE_LABEL)),
  options: z.array(z.string().trim().min(1).max(100)).max(30, "Maksimal 30 pilihan"),
  required: z.boolean(),
  categoryIds: z.array(z.uuid()).max(50),
  isActive: z.boolean(),
  stepId: z.uuid().nullable(),
}).refine((d) => !PILIHAN.includes(d.type) || new Set(d.options).size >= 2, {
  path: ["options"], message: "Isi minimal dua pilihan jawaban yang berbeda",
})
export type QuestionInput = z.infer<typeof pertanyaanSchema>

export async function saveQuestion(input: QuestionInput): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    const { id, ...d } = pertanyaanSchema.parse(input)
    const langkah = await langkahForm()
    // Tanpa pilihan berarti langkah Survei. Disimpan sebagai id langkahnya supaya urutannya satu daftar.
    const stepId = d.stepId ?? langkah.find((s) => s.key === "SURVEI")!.id
    if (!langkah.some((s) => s.id === stepId)) throw new UserError("Langkah formulir tidak ditemukan. Muat ulang halaman.")
    const data = { ...d, stepId, hint: d.hint || null, options: PILIHAN.includes(d.type) ? [...new Set(d.options)] : [] }
    if (id) {
      const lama = await prisma.surveyQuestion.findUniqueOrThrow({ where: { id }, include: { _count: { select: { answers: true } } } })
      // Jawaban lama disimpan sesuai jenisnya, jadi jenis tidak boleh diganti setelah ada jawaban.
      if (lama._count.answers && lama.type !== d.type) throw new UserError("Jenis jawaban tidak bisa diganti karena sudah ada jawaban. Buat pertanyaan baru saja.")
      await prisma.surveyQuestion.update({ where: { id }, data })
    } else {
      const akhir = await prisma.surveyQuestion.aggregate({ _max: { sortOrder: true } })
      const q = await prisma.surveyQuestion.create({ data: { ...data, sortOrder: (akhir._max.sortOrder ?? -1) + 1 } })
      await audit(user.id, "QUESTION_SAVE", "SurveyQuestion", q.id, { label: q.label, baru: true })
      return segar()
    }
    await audit(user.id, "QUESTION_SAVE", "SurveyQuestion", id, { label: d.label, aktif: d.isActive })
    segar()
  })
}

/** Pertanyaan yang sudah punya jawaban hanya bisa dinonaktifkan supaya jawaban lama tetap ada. */
export async function deleteQuestion(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    if (await prisma.surveyAnswer.count({ where: { questionId: z.uuid().parse(id) } })) {
      throw new UserError("Pertanyaan ini sudah punya jawaban. Nonaktifkan saja supaya jawabannya tidak hilang.")
    }
    const q = await prisma.surveyQuestion.delete({ where: { id } })
    await audit(user.id, "QUESTION_DELETE", "SurveyQuestion", id, { label: q.label })
    segar()
  })
}

/** Menggeser pertanyaan di dalam langkahnya sendiri. Pertanyaan tanpa langkah termasuk langkah Survei. */
export async function moveQuestion(id: string, arah: -1 | 1): Promise<Result> {
  return run(async () => {
    await authorize("survey.manage")
    const q = await prisma.surveyQuestion.findUniqueOrThrow({ where: { id: z.uuid().parse(id) }, select: { stepId: true } })
    const survei = (await langkahForm()).find((s) => s.key === "SURVEI")!.id
    const where = !q.stepId || q.stepId === survei ? { OR: [{ stepId: null }, { stepId: survei }] } : { stepId: q.stepId }
    const semua = await prisma.surveyQuestion.findMany({ where, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } })
    const i = semua.findIndex((q) => q.id === id)
    const j = i + (arah === 1 ? 1 : -1)
    if (i < 0 || j < 0 || j >= semua.length) return
    ;[semua[i], semua[j]] = [semua[j], semua[i]]
    await prisma.$transaction(semua.map((q, n) => prisma.surveyQuestion.update({ where: { id: q.id }, data: { sortOrder: n } })))
    segar()
  })
}

const langkahSchema = z.object({
  id: z.uuid().nullable(),
  name: z.string().trim().min(2, "Nama langkah minimal 2 karakter").max(40),
  hidden: z.boolean(),
})
export type FormStepInput = z.infer<typeof langkahSchema>

/** Langkah bawaan hanya bisa diganti nama (dan disembunyikan bila isiannya tidak wajib). */
export async function saveFormStep(input: FormStepInput): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    const { id, name, hidden } = langkahSchema.parse(input)
    if (["persetujuan", "tinjau"].includes(name.toLowerCase())) throw new UserError(`"${name}" sudah dipakai langkah akhir formulir.`)
    const sama = await prisma.formStep.findFirst({ where: { name: { equals: name, mode: "insensitive" }, NOT: id ? { id } : undefined } })
    if (sama) throw new UserError(`Langkah "${sama.name}" sudah ada.`)
    let s
    if (id) {
      const lama = await prisma.formStep.findUniqueOrThrow({ where: { id } })
      if (hidden && !(lama.key && BISA_DISEMBUNYIKAN.includes(lama.key))) throw new UserError("Isian bawaan langkah ini wajib, jadi tidak bisa disembunyikan.")
      s = await prisma.formStep.update({ where: { id }, data: { name, hidden: !!lama.key && hidden } })
    } else {
      const akhir = await prisma.formStep.aggregate({ _max: { sortOrder: true } })
      s = await prisma.formStep.create({ data: { name, sortOrder: (akhir._max.sortOrder ?? -1) + 1 } })
    }
    await audit(user.id, "STEP_SAVE", "FormStep", s.id, { name, baru: !id, sembunyi: s.hidden })
    segar()
  })
}

/** Hanya langkah buatan admin. Pertanyaan di dalamnya tidak terhapus, pindah ke langkah Survei. */
export async function deleteFormStep(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    const s = await prisma.formStep.findUniqueOrThrow({ where: { id: z.uuid().parse(id) } })
    if (s.key) throw new UserError("Langkah bawaan tidak bisa dihapus.")
    await prisma.formStep.delete({ where: { id } })
    await audit(user.id, "STEP_DELETE", "FormStep", id, { name: s.name })
    segar()
  })
}

export async function moveFormStep(id: string, arah: -1 | 1): Promise<Result> {
  return run(async () => {
    await authorize("survey.manage")
    const semua = await langkahForm()
    const i = semua.findIndex((s) => s.id === id)
    const j = i + (arah === 1 ? 1 : -1)
    if (i < 0 || j < 0 || j >= semua.length) return
    ;[semua[i], semua[j]] = [semua[j], semua[i]]
    await prisma.$transaction(semua.map((s, n) => prisma.formStep.update({ where: { id: s.id }, data: { sortOrder: n } })))
    segar()
  })
}
