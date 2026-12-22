"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize } from "@/lib/auth"
import { UserError } from "@/lib/errors"
import { QUESTION_TYPE_LABEL, keys } from "@/lib/labels"
import { prisma } from "@/lib/prisma"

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
  groupId: z.uuid().nullable(),
}).refine((d) => !PILIHAN.includes(d.type) || new Set(d.options).size >= 2, {
  path: ["options"], message: "Isi minimal dua pilihan jawaban yang berbeda",
})
export type QuestionInput = z.infer<typeof pertanyaanSchema>

export async function saveQuestion(input: QuestionInput): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    const { id, ...d } = pertanyaanSchema.parse(input)
    const data = { ...d, hint: d.hint || null, options: PILIHAN.includes(d.type) ? [...new Set(d.options)] : [] }
    if (d.groupId && !(await prisma.questionGroup.count({ where: { id: d.groupId } }))) throw new UserError("Kategori pertanyaan tidak ditemukan. Muat ulang halaman.")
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

/** Menggeser pertanyaan di dalam kategori pertanyaannya sendiri. */
export async function moveQuestion(id: string, arah: -1 | 1): Promise<Result> {
  return run(async () => {
    await authorize("survey.manage")
    const q = await prisma.surveyQuestion.findUniqueOrThrow({ where: { id: z.uuid().parse(id) }, select: { groupId: true } })
    const semua = await prisma.surveyQuestion.findMany({ where: { groupId: q.groupId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } })
    const i = semua.findIndex((q) => q.id === id)
    const j = i + (arah === 1 ? 1 : -1)
    if (i < 0 || j < 0 || j >= semua.length) return
    ;[semua[i], semua[j]] = [semua[j], semua[i]]
    await prisma.$transaction(semua.map((q, n) => prisma.surveyQuestion.update({ where: { id: q.id }, data: { sortOrder: n } })))
    segar()
  })
}

const kategoriSchema = z.object({
  id: z.uuid().nullable(),
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter").max(60),
})
export type QuestionGroupInput = z.infer<typeof kategoriSchema>

export async function saveQuestionGroup(input: QuestionGroupInput): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    const { id, name } = kategoriSchema.parse(input)
    const sama = await prisma.questionGroup.findFirst({ where: { name: { equals: name, mode: "insensitive" }, NOT: id ? { id } : undefined } })
    if (sama) throw new UserError(`Kategori "${sama.name}" sudah ada.`)
    const g = id
      ? await prisma.questionGroup.update({ where: { id }, data: { name } })
      : await prisma.questionGroup.create({ data: { name, sortOrder: ((await prisma.questionGroup.aggregate({ _max: { sortOrder: true } }))._max.sortOrder ?? -1) + 1 } })
    await audit(user.id, "GROUP_SAVE", "QuestionGroup", g.id, { name, baru: !id })
    segar()
  })
}

/** Pertanyaan di dalamnya tidak ikut terhapus, hanya pindah ke "Pertanyaan lainnya". */
export async function deleteQuestionGroup(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    const g = await prisma.questionGroup.delete({ where: { id: z.uuid().parse(id) } })
    await audit(user.id, "GROUP_DELETE", "QuestionGroup", id, { name: g.name })
    segar()
  })
}

export async function moveQuestionGroup(id: string, arah: -1 | 1): Promise<Result> {
  return run(async () => {
    await authorize("survey.manage")
    const semua = await prisma.questionGroup.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } })
    const i = semua.findIndex((g) => g.id === id)
    const j = i + (arah === 1 ? 1 : -1)
    if (i < 0 || j < 0 || j >= semua.length) return
    ;[semua[i], semua[j]] = [semua[j], semua[i]]
    await prisma.$transaction(semua.map((g, n) => prisma.questionGroup.update({ where: { id: g.id }, data: { sortOrder: n } })))
    segar()
  })
}
