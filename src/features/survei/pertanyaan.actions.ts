"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { run, type Result } from "@/lib/action"
import { audit } from "@/lib/audit"
import { authorize } from "@/lib/auth"
import { UserError } from "@/lib/errors"
import { QUESTION_TYPE_LABEL, keys } from "@/lib/labels"
import { ISIAN_SISTEM, SISTEM } from "@/features/survei/form-fields"
import { KUNCI_BAWAAN, LANGKAH_BAWAAN } from "@/features/survei/form-steps"
import { prisma } from "@/lib/prisma"
import { langkahForm, seedFormulir } from "@/features/survei/survei.service"
import { can } from "@/lib/permissions"
import { cleanupImages } from "@/features/umkm/umkm.service"
import { pilihanTerpakai } from "@/features/survei/pilihan"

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
      if (lama.systemKey) throw new UserError("Isian sistem diubah lewat tombol Edit pada isian itu.")
      if (lama.deletedAt) throw new UserError("Pertanyaan ini ada di tempat sampah. Pulihkan dulu sebelum diubah.")
      // Pindah langkah: taruh di akhir langkah barunya.
      if (lama.stepId !== stepId) Object.assign(data, { sortOrder: await akhirUrutan() })
      // Jawaban lama disimpan sesuai jenisnya, jadi jenis tidak boleh diganti setelah ada jawaban.
      if (lama._count.answers && lama.type !== d.type) throw new UserError("Jenis jawaban tidak bisa diganti karena sudah ada jawaban. Buat pertanyaan baru saja.")
      // Jawaban lama hanya sah bila pilihannya masih ada; pilihan yang sudah dipakai tidak boleh dihapus atau diganti namanya.
      if (PILIHAN.includes(lama.type) && lama._count.answers && lama.options.some((o) => !data.options.includes(o))) {
        const jawaban = await prisma.surveyAnswer.findMany({ where: { questionId: id }, select: { value: true } })
        const terpakai = pilihanTerpakai(lama.options, data.options, jawaban.map((j) => j.value))
        if (terpakai.length) {
          throw new UserError(`Pilihan ${terpakai.map((o) => `"${o}"`).join(", ")} sudah dipakai di jawaban UMKM, jadi tidak bisa dihapus atau diganti namanya. Tambahkan pilihan baru saja.`)
        }
      }
      await prisma.surveyQuestion.update({ where: { id }, data })
    } else {
      const q = await prisma.surveyQuestion.create({ data: { ...data, sortOrder: await akhirUrutan() } })
      await audit(user.id, "QUESTION_SAVE", "SurveyQuestion", q.id, { label: q.label, baru: true })
      return segar()
    }
    await audit(user.id, "QUESTION_SAVE", "SurveyQuestion", id, { label: d.label, aktif: d.isActive })
    segar()
  })
}

const akhirUrutan = async () => ((await prisma.surveyQuestion.aggregate({ _max: { sortOrder: true } }))._max.sortOrder ?? 999) + 1

const sistemSchema = z.object({
  id: z.uuid(),
  label: z.string().trim().min(2, "Label minimal 2 karakter").max(200),
  hint: z.string().trim().max(300),
  stepId: z.uuid(),
  required: z.boolean(),
  isActive: z.boolean().optional(),
})
export type SystemFieldInput = z.infer<typeof sistemSchema>

/** Isian sistem: label, petunjuk, langkah, wajib, dan status tampil bisa diubah. Kolom datanya tetap. */
export async function saveSystemField(input: SystemFieldInput): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    const d = sistemSchema.parse(input)
    const lama = await prisma.surveyQuestion.findUniqueOrThrow({ where: { id: d.id } })
    const f = lama.systemKey ? SISTEM.get(lama.systemKey) : undefined
    if (!f) throw new UserError("Ini bukan isian sistem.")
    if (!(await prisma.formStep.count({ where: { id: d.stepId } }))) throw new UserError("Langkah formulir tidak ditemukan. Muat ulang halaman.")
    const nextActive = d.isActive === undefined ? lama.isActive : (f.kunci ? true : d.isActive)
    await prisma.surveyQuestion.update({
      where: { id: d.id },
      data: {
        label: d.label, hint: d.hint || null, stepId: d.stepId,
        // Wajib hanya bisa diubah pada isian yang memang bisa kosong; yang terkunci selalu wajib.
        required: f.bisaWajib ? d.required : !!f.wajib,
        isActive: nextActive,
        ...(lama.stepId !== d.stepId && { sortOrder: await akhirUrutan() }),
      },
    })
    await audit(user.id, "QUESTION_SAVE", "SurveyQuestion", d.id, { isian: f.key, label: d.label, aktif: nextActive })
    segar()
  })
}

/** Menyembunyikan atau memulihkan isian. Datanya tidak dihapus. Isian terkunci tidak bisa disembunyikan. */
export async function setQuestionActive(id: string, aktif: boolean): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    const q = await prisma.surveyQuestion.findUniqueOrThrow({ where: { id: z.uuid().parse(id) } })
    if (q.deletedAt) throw new UserError("Pertanyaan ini ada di tempat sampah. Pulihkan dulu dari tempat sampah.")
    if (!aktif && q.systemKey && SISTEM.get(q.systemKey)?.kunci) throw new UserError(`"${q.label}" wajib ada, jadi tidak bisa disembunyikan.`)
    await prisma.surveyQuestion.update({ where: { id }, data: { isActive: aktif } })
    await audit(user.id, "QUESTION_SAVE", "SurveyQuestion", id, { label: q.label, aktif })
    segar()
  })
}

/**
 * Mengembalikan isian sistem dan langkah bawaan seperti hasil seeder: label, petunjuk, wajib,
 * langkah, urutan, dan tampil. Pertanyaan dan langkah buatan admin tidak dihapus, hanya ditaruh setelahnya.
 */
export async function resetFormulir(): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    await seedFormulir()
    const langkah = await langkahForm()
    const id = new Map(langkah.map((s) => [s.key, s.id]))
    const bawaan = new Set(KUNCI_BAWAAN.map((k) => LANGKAH_BAWAAN[k].toLowerCase()))
    // Nama bawaan yang sedang dipakai langkah buatan admin dilewati supaya tetap unik.
    const dipakai = new Set(langkah.filter((s) => !s.key && bawaan.has(s.name.toLowerCase())).map((s) => s.name.toLowerCase()))
    await prisma.$transaction([
      ...KUNCI_BAWAAN.map((k, i) => prisma.formStep.update({ where: { key: k }, data: { sortOrder: i, ...(!dipakai.has(LANGKAH_BAWAAN[k].toLowerCase()) && { name: LANGKAH_BAWAAN[k] }) } })),
      ...langkah.filter((s) => !s.key).map((s, i) => prisma.formStep.update({ where: { id: s.id }, data: { sortOrder: 100 + i } })),
      ...ISIAN_SISTEM.map((f, i) => prisma.surveyQuestion.update({
        where: { systemKey: f.key },
        data: { label: f.label, hint: f.hint ?? null, required: !!f.wajib, isActive: true, stepId: id.get(f.step)!, sortOrder: i },
      })),
      prisma.surveyQuestion.updateMany({ where: { systemKey: null, sortOrder: { lt: 1000 } }, data: { sortOrder: { increment: 1000 } } }),
    ])
    await audit(user.id, "QUESTION_SAVE", "SurveyQuestion", null, { kembalikanBawaan: true })
    segar()
  })
}

/**
 * Hapus pertanyaan tambahan. Yang belum pernah dijawab langsung dihapus. Yang sudah punya jawaban dipindah ke
 * tempat sampah: hilang dari formulir dan daftar, jawabannya tetap tersimpan dan bisa dipulihkan.
 */
export async function deleteQuestion(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    const q = await prisma.surveyQuestion.findUniqueOrThrow({ where: { id: z.uuid().parse(id) }, include: { _count: { select: { answers: true } } } })
    if (q.systemKey) throw new UserError("Isian sistem tidak bisa dihapus. Sembunyikan saja bila tidak dipakai.")
    if (q.deletedAt) return segar()
    if (q._count.answers) {
      await prisma.surveyQuestion.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } })
      await audit(user.id, "QUESTION_TRASH", "SurveyQuestion", id, { label: q.label, jawaban: q._count.answers })
    } else {
      await prisma.surveyQuestion.delete({ where: { id } })
      await audit(user.id, "QUESTION_DELETE", "SurveyQuestion", id, { label: q.label })
    }
    segar()
  })
}

/** Keluarkan dari tempat sampah. Pertanyaan kembali dalam keadaan disembunyikan, admin yang memutuskan kapan tampil. */
export async function restoreQuestion(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    const q = await prisma.surveyQuestion.update({ where: { id: z.uuid().parse(id), deletedAt: { not: null } }, data: { deletedAt: null, isActive: false, sortOrder: await akhirUrutan() } })
    await audit(user.id, "QUESTION_RESTORE", "SurveyQuestion", id, { label: q.label })
    segar()
  })
}

/** Hapus permanen beserta semua jawabannya. Hanya super admin, dan hanya dari tempat sampah. */
export async function purgeQuestion(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    if (!can(user, "settings.manage")) throw new UserError("Hanya super admin yang bisa menghapus permanen.")
    const qid = z.uuid().parse(id)
    const q = await prisma.surveyQuestion.findUniqueOrThrow({ where: { id: qid }, select: { label: true, deletedAt: true } })
    if (!q.deletedAt) throw new UserError("Pindahkan ke tempat sampah dulu sebelum menghapus permanen.")
    const foto = await prisma.$transaction(async (tx) => {
      const jawaban = await tx.surveyAnswer.findMany({ where: { questionId: qid }, select: { imageKeys: true } })
      await tx.surveyAnswer.deleteMany({ where: { questionId: qid } })
      await tx.surveyQuestion.delete({ where: { id: qid } })
      return { jumlah: jawaban.length, kunci: jawaban.flatMap((j) => j.imageKeys) }
    })
    await audit(user.id, "QUESTION_PURGE", "SurveyQuestion", qid, { label: q.label, jawaban: foto.jumlah, foto: foto.kunci.length })
    // Setelah data terhapus: file foto jawaban dibuang bila tidak dirujuk data lain. Gagal hapus file tidak membatalkan apa pun.
    await cleanupImages(foto.kunci).catch((e) => console.error("Gagal membersihkan foto jawaban", e))
    segar()
  })
}

/** Menggeser pertanyaan di dalam langkahnya sendiri. Pertanyaan tanpa langkah termasuk langkah Survei. */
export async function moveQuestion(id: string, arah: -1 | 1): Promise<Result> {
  return run(async () => {
    await authorize("survey.manage")
    const q = await prisma.surveyQuestion.findUniqueOrThrow({ where: { id: z.uuid().parse(id) }, select: { stepId: true, isActive: true } })
    const survei = (await langkahForm()).find((s) => s.key === "SURVEI")!.id
    const where = !q.stepId || q.stepId === survei ? { OR: [{ stepId: null }, { stepId: survei }] } : { stepId: q.stepId }
    const semua = await prisma.surveyQuestion.findMany({ where: { ...where, deletedAt: null }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true, isActive: true } })
    const i = semua.findIndex((x) => x.id === id)
    // Tetangga dengan status tampil yang sama: yang tampil dan yang disembunyikan didaftar terpisah di halaman admin.
    let j = i + arah
    while (j >= 0 && j < semua.length && semua[j].isActive !== q.isActive) j += arah
    if (i < 0 || j < 0 || j >= semua.length) return
    ;[semua[i], semua[j]] = [semua[j], semua[i]]
    await prisma.$transaction(semua.map((q, n) => prisma.surveyQuestion.update({ where: { id: q.id }, data: { sortOrder: n } })))
    segar()
  })
}

const langkahSchema = z.object({
  id: z.uuid().nullable(),
  name: z.string().trim().min(2, "Nama langkah minimal 2 karakter").max(40),
})
export type FormStepInput = z.infer<typeof langkahSchema>

/** Ganti nama langkah, atau buat langkah baru di akhir. */
export async function saveFormStep(input: FormStepInput): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    const { id, name } = langkahSchema.parse(input)
    if (["persetujuan", "tinjau"].includes(name.toLowerCase())) throw new UserError(`"${name}" sudah dipakai langkah akhir formulir.`)
    const sama = await prisma.formStep.findFirst({ where: { name: { equals: name, mode: "insensitive" }, NOT: id ? { id } : undefined } })
    if (sama) throw new UserError(`Langkah "${sama.name}" sudah ada.`)
    let s
    if (id) {
      s = await prisma.formStep.update({ where: { id }, data: { name } })
    } else {
      const akhir = await prisma.formStep.aggregate({ _max: { sortOrder: true } })
      s = await prisma.formStep.create({ data: { name, sortOrder: (akhir._max.sortOrder ?? -1) + 1 } })
    }
    await audit(user.id, "STEP_SAVE", "FormStep", s.id, { name, baru: !id })
    segar()
  })
}

/** Hanya langkah buatan admin tanpa isian sistem. Pertanyaan buatan admin di dalamnya pindah ke langkah Survei. */
export async function deleteFormStep(id: string): Promise<Result> {
  return run(async () => {
    const user = await authorize("survey.manage")
    const s = await prisma.formStep.findUniqueOrThrow({ where: { id: z.uuid().parse(id) } })
    if (s.key) throw new UserError("Langkah bawaan tidak bisa dihapus. Langkah yang kosong otomatis tidak tampil di formulir.")
    if (await prisma.surveyQuestion.count({ where: { stepId: id, systemKey: { not: null } } })) throw new UserError("Pindahkan dulu isian sistem di langkah ini ke langkah lain.")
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
