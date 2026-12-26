import { BadgeCheck, BriefcaseBusiness, ChartNoAxesColumnIncreasing, CupSoda, Flower2, Leaf, MapPin, Palette, Pencil, Plus, Scissors, ShoppingBasket, Tag, Trash2, Utensils } from "lucide-react"
import type { Prisma } from "@prisma/client"
import { ActionButton } from "@/components/admin/action-button"
import { CategoryDialog, RwDialog, ScaleDialog } from "@/features/master/components/master-dialogs"
import { sampulKategori } from "@/features/master/sampul"
import { deleteCategory, deleteScale } from "@/features/master/master.actions"
import { rwOptions } from "@/features/master/wilayah"
import { QuestionDialog, SystemFieldDialog } from "@/features/survei/components/question-dialog"
import { SISTEM } from "@/features/survei/form-fields"
import { langkahForm, seedFormulir } from "@/features/survei/survei.service"
import { requireUser } from "@/lib/auth"
import { can } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { ReferenceTable, type Reference } from "./reference-table"
import "./master.css"

const categoryIcons = new Map(Object.entries({
  "kuliner-dan-makanan": Utensils, minuman: CupSoda, jasa: BriefcaseBusiness,
  perdagangan: ShoppingBasket, "fashion-dan-pakaian": Scissors, kerajinan: Palette,
  "pertanian-dan-olahan": Leaf, kecantikan: Flower2,
}))
const legalFields = {
  nib: { code: "NIB", filled: { nibStatus: { not: "UNKNOWN" } } },
  halalStatus: { code: "HALAL", filled: { halalStatus: { not: "UNKNOWN" } } },
  permitStatus: { code: "PIRT", filled: { permitStatus: { not: "UNKNOWN" } } },
  otherCertification: { code: "SERT", filled: { otherCertification: { not: "" } } },
} satisfies Record<string, { code: string; filled: Prisma.UmkmWhereInput }>

function edit(name: string) {
  return <button type="button" className="master-edit-button" aria-label={`Ubah ${name}`}><Pencil size={14} aria-hidden />Ubah</button>
}
const add = <button className="master-add"><Plus size={16}/>Tambah Data Master</button>
const numericCode = (prefix: string, n: number) => `${prefix}-${String(n).padStart(2, "0")}`

export default async function Page() {
  const user = await requireUser("category.manage")
  const surveyAccess = can(user, "survey.manage")
  await seedFormulir()
  const legalKeys = Object.keys(legalFields)
  const [categories, scales, rwNotes, usage, legal, filled, steps] = await Promise.all([
    prisma.category.findMany({ orderBy: { referenceNo: "asc" }, include: { _count: { select: { umkm: true } } } }),
    prisma.businessScale.findMany({ orderBy: [{ sortOrder: "asc" }, { referenceNo: "asc" }], include: { _count: { select: { umkm: true } } } }),
    prisma.siteSetting.findMany({ where: { key: { in: rwOptions.map(r => `wilayah.rw.${r.value}`) } } }),
    prisma.umkm.groupBy({ by: ["categoryId", "scaleId", "rw"], where: { deletedAt: null }, _count: { _all: true } }),
    prisma.surveyQuestion.findMany({
      where: { OR: [{ systemKey: { in: legalKeys } }, { systemKey: null, step: { key: "LEGALITAS" } }] },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      include: { _count: { select: { answers: { where: { umkm: { deletedAt: null } } } } } },
    }),
    Promise.all(Object.entries(legalFields).map(async ([key, field]) =>
      [key, await prisma.umkm.count({ where: { deletedAt: null, ...field.filled } })] as const)),
    langkahForm(),
  ])
  const legalCounts = new Map(filled)
  const categoryCounts = new Map<string, number>()
  const scaleCounts = new Map<string, number>()
  const regionCounts = new Map<string, number>()
  for (const group of usage) {
    const n = group._count._all
    if (group.categoryId) categoryCounts.set(group.categoryId, (categoryCounts.get(group.categoryId) ?? 0) + n)
    if (group.scaleId) scaleCounts.set(group.scaleId, (scaleCounts.get(group.scaleId) ?? 0) + n)
    if (group.rw) {
      const rw = group.rw.trim().padStart(2, "0")
      regionCounts.set(rw, (regionCounts.get(rw) ?? 0) + n)
    }
  }
  const usedColors = categories.map(c => c.color)
  const categoryRows = categories.map(c => {
    const Icon = categoryIcons.get(c.slug) ?? Tag
    return {
      id: c.id, code: numericCode("KAT", c.referenceNo), name: c.name, description: c.description ?? "",
      count: categoryCounts.get(c.id) ?? 0, active: c.isActive,
      icon: <span className="inline-flex items-center gap-1.5"><span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} aria-hidden="true" /><Icon size={16}/></span>,
      actions: <><CategoryDialog usedColors={usedColors} value={{ id: c.id, name: c.name, color: c.color, description: c.description ?? "", isActive: c.isActive, coverKey: c.coverKey ?? "" }} coverUrl={sampulKategori(c)}>{edit(c.name)}</CategoryDialog>
        {!c._count.umkm && <ActionButton size="icon-sm" variant="ghost" className="master-delete" aria-label={`Hapus ${c.name}`} title={`Hapus ${c.name}`} action={deleteCategory.bind(null, c.id)} confirm={{ title: "Hapus kategori", text: `Hapus kategori ${c.name} dari daftar referensi?` }} success="Kategori dihapus."><Trash2/></ActionButton>}</>,
    }
  })
  const scaleRows = scales.map(s => ({
    id: s.id, code: numericCode("SKL", s.referenceNo), name: s.name, description: s.description ?? "",
    count: scaleCounts.get(s.id) ?? 0, active: s.isActive, icon: <ChartNoAxesColumnIncreasing size={16}/>,
    actions: <><ScaleDialog value={{ id: s.id, name: s.name, description: s.description ?? "", isActive: s.isActive }}>{edit(s.name)}</ScaleDialog>
      {!s._count.umkm && <ActionButton size="icon-sm" variant="ghost" className="master-delete" aria-label={`Hapus ${s.name}`} title={`Hapus ${s.name}`} action={deleteScale.bind(null, s.id)} confirm={{ title: "Hapus skala usaha", text: `Hapus skala ${s.name} dari daftar referensi?` }} success="Skala dihapus."><Trash2/></ActionButton>}</>,
  }))
  const regionRows = rwOptions.map(({ value }) => {
    const note = rwNotes.find(r => r.key === `wilayah.rw.${value}`)?.value
    const description = typeof note === "string" ? note : ""
    return {
      id: value, code: `RW-${value}`, name: `RW ${value}`, description: description || "Kelurahan Medokan Semampir",
      count: regionCounts.get(value) ?? 0, active: true, icon: <MapPin size={16}/>,
      actions: <RwDialog rw={value} description={description}>{edit(`RW ${value}`)}</RwDialog>,
    }
  })
  const legalStep = steps.find(s => s.key === "LEGALITAS")
  const choices = categories.filter(c => c.isActive).map(({ id, name }) => ({ id, name }))
  const legalRows: Reference[] = legal.map(q => {
    const system = q.systemKey ? SISTEM.get(q.systemKey) : undefined
    const field = legalFields[q.systemKey as keyof typeof legalFields]
    const name = q.label
    const base = { id: q.id, label: name, hint: q.hint ?? "", required: q.required }
    const actions = !surveyAccess ? undefined : system && q.stepId
      ? <SystemFieldDialog steps={steps} bisaWajib={!!system.bisaWajib} value={{ ...base, stepId: q.stepId }}>{edit(name)}</SystemFieldDialog>
      : <QuestionDialog steps={steps} categories={choices} terkunci={q._count.answers > 0} value={{ ...base, stepId: q.stepId, type: q.type, options: q.options, categoryIds: q.categoryIds, isActive: q.isActive }}>{edit(name)}</QuestionDialog>
    return {
      id: q.id, code: field?.code ?? `IZN-${q.id.slice(0, 8).toUpperCase()}`, name, description: q.hint ?? system?.jenis ?? "",
      count: legalCounts.get(q.systemKey ?? "") ?? q._count.answers, active: q.isActive, icon: <BadgeCheck size={16}/>, actions,
    }
  })
  return <ReferenceTable groups={[
    { label: "Kategori Usaha", rows: categoryRows, add: <CategoryDialog usedColors={usedColors}>{add}</CategoryDialog>, footer: "Kategori aktif tersedia di formulir survei KKN" },
    { label: "Wilayah RW", rows: regionRows, footer: "Wilayah pendataan Kelurahan Medokan Semampir" },
    { label: "Legalitas & Izin", rows: legalRows, add: surveyAccess && legalStep && <QuestionDialog categories={choices} steps={steps} stepId={legalStep.id}>{add}</QuestionDialog>, footer: "Jumlah UMKM yang sudah mengisi data legalitas" },
    { label: "Skala Usaha", rows: scaleRows, add: <ScaleDialog>{add}</ScaleDialog>, footer: "Skala usaha digunakan untuk pendataan internal" },
  ]}/>
}
