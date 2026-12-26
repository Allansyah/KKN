import "./setup"
import assert from "node:assert/strict"
import { after, before, beforeEach, test } from "node:test"
import sharp from "sharp"
import { ConflictError } from "../src/lib/errors"
import { DEFAULT_ADMIN_KKN, can, canAddProduct, canEditUmkm, needsProductReview, type Actor } from "../src/lib/permissions"
import { tujuanMasuk, waLink, waPesanan } from "../src/lib/format"
import { getLockedStaff, getLoginLockUntil, LOGIN_LOCK_MINUTES, MAX_LOGIN_FAILURES } from "../src/lib/login-lock"
import { prisma } from "../src/lib/prisma"
import { DEFAULT_SETTINGS } from "../src/features/pengaturan/pengaturan.schema"
import { DEFAULT_FAQ, faqSettingsSchema, getFaqSettings } from "../src/features/faq/faq.schema"
import { readLocalImage, saveImage } from "../src/lib/storage"
import { emptyProduct, EMPTY_UMKM, submitIssues, umkmSchema, urlValid, type UmkmForm } from "../src/features/umkm/umkm.schema"
import { ISIAN_SISTEM } from "../src/features/survei/form-fields"
import { pilihanTerpakai } from "../src/features/survei/pilihan"
import { langkahUntuk, susunLangkah } from "../src/features/survei/form-steps"
import { categoryProductPhotos, getPublic, listPins, listPublic, listPublicProducts } from "../src/features/publik/publik.service"
import { hideUmkm, publishUmkm, reviewUmkm, submitUmkm } from "../src/features/verifikasi/verifikasi.service"
import { getStats } from "../src/features/laporan/laporan.service"
import { langkahForm, loadBekal, pertanyaanAktif, seedFormulir } from "../src/features/survei/survei.service"
import { adminWhere, saveUmkm, toForm, umkmInclude } from "../src/features/umkm/umkm.service"

let kkn: Actor, kkn2: Actor, bos: Actor, categoryId: string
const key = () => crypto.randomUUID()
const semuaSetuju = Object.fromEntries(Object.keys(EMPTY_UMKM.consents).map((k) => [k, true])) as UmkmForm["consents"]

const isi = (ubah: Partial<UmkmForm> = {}): UmkmForm => umkmSchema.parse({
  ...EMPTY_UMKM, businessName: "Warung Uji", ownerName: "NAMA-RAHASIA", privatePhone: "081200000001", whatsapp: "0812-0000-0002", altPhone: "081200000003",
  categoryId, description: "Deskripsi yang cukup panjang", address: "ALAMAT-RAHASIA", rt: "2", rw: "3", latitude: -7.3, longitude: 112.78,
  nibStatus: "OWNED", nibNumber: "1234567890123", challenges: "KENDALA-RAHASIA", notes: "CATATAN-RAHASIA",
  products: [{ ...emptyProduct(), name: "Nasi", price: 15000 }], social: { ...EMPTY_UMKM.social, INSTAGRAM: "https://instagram.com/rahasia" },
  consents: semuaSetuju, ...ubah,
})
async function sampaiTerbit(values: UmkmForm) {
  const id = key()
  const { revision } = await saveUmkm(kkn, id, values, 0, key())
  await submitUmkm(kkn, id)
  await reviewUmkm(bos, id, { decision: "VERIFIED", notes: "", revision })
  await publishUmkm(bos, id, DEFAULT_SETTINGS.criteria)
  return prisma.umkm.findUniqueOrThrow({ where: { id } })
}

before(async () => {
  const [{ db }] = await prisma.$queryRaw<{ db: string }[]>`select current_database() as db`
  assert.match(db, /_test$/)
})
beforeEach(async () => {
  await prisma.$executeRawUnsafe(`TRUNCATE "AuditLog","Umkm","Category","User","Role","SiteSetting","SurveyQuestion","FormStep","BusinessScale" CASCADE`)
  const buat = async (role: string, email: string, permissions: string[]): Promise<Actor> => {
    const u = await prisma.user.create({ data: { name: email, email, passwordHash: "x", role: { connectOrCreate: { where: { name: role }, create: { name: role, description: role, permissions } } } } })
    return { id: u.id, role, permissions }
  }
  kkn = await buat("ADMIN_KKN", "a", DEFAULT_ADMIN_KKN)
  kkn2 = await buat("ADMIN_KKN", "b", DEFAULT_ADMIN_KKN)
  bos = await buat("SUPER_ADMIN", "c", [])
  categoryId = (await prisma.category.create({ data: { name: "Kuliner", slug: "kuliner" } })).id
})
after(() => prisma.$disconnect())

test("blokir login berakhir saat jumlah percobaan gagal dalam jendela turun di bawah batas", async () => {
  const email = "petugas@example.test"
  const windowMs = LOGIN_LOCK_MINUTES * 60_000
  const now = Date.now()
  const attempts = Array.from({ length: MAX_LOGIN_FAILURES + 1 }, (_, i) => ({
    action: "LOGIN_FAILED",
    entityType: "User",
    entityId: email,
    createdAt: new Date(now - windowMs + (i + 1) * 1000),
  }))
  await prisma.auditLog.createMany({ data: attempts.slice(0, MAX_LOGIN_FAILURES - 1) })
  assert.equal(await getLoginLockUntil(email, now), null)
  await prisma.auditLog.createMany({ data: attempts.slice(MAX_LOGIN_FAILURES - 1) })
  assert.equal(await getLoginLockUntil(email, now), now + 2000)
  assert.equal(await getLoginLockUntil(email, now + 1000), now + 2000)
  assert.equal(await getLoginLockUntil(email, now + 2000), null)
  assert.equal(await getLoginLockUntil("lain@example.test", now), null)
})

test("membuka akses petugas mempertahankan audit dan mulai menghitung kegagalan baru", async () => {
  const now = Date.now()
  const failures = (email: string, time: number) => Array.from({ length: MAX_LOGIN_FAILURES }, () => ({
    action: "LOGIN_FAILED", entityType: "User", entityId: email, createdAt: new Date(time),
  }))
  await prisma.auditLog.createMany({ data: [...failures("a", now - 3000), ...failures("c", now - 3000)] })
  assert.deepEqual((await getLockedStaff(now)).map(u => u.id), [kkn.id])
  await prisma.auditLog.create({ data: { action: "LOGIN_UNLOCK", entityType: "User", entityId: "a", userId: bos.id, createdAt: new Date(now - 2000) } })
  assert.equal(await getLoginLockUntil("a", now), null)
  assert.deepEqual(await getLockedStaff(now), [])
  await prisma.auditLog.createMany({ data: failures("a", now - 1000) })
  assert.ok(await getLoginLockUntil("a", now))
  assert.equal(await prisma.auditLog.count({ where: { action: "LOGIN_FAILED", entityId: "a" } }), MAX_LOGIN_FAILURES * 2)
})

test("draft cukup nama usaha; pengiriman menolak data belum lengkap; NIB tidak wajib", async () => {
  const id = key()
  await saveUmkm(kkn, id, { ...EMPTY_UMKM, businessName: "Baru" }, 0, key())
  await assert.rejects(submitUmkm(kkn, id), /Belum lengkap/)
  const { revision } = await saveUmkm(kkn, id, isi({ nibStatus: "NONE", nibNumber: "" }), 1, key())
  assert.equal(revision, 2)
  await submitUmkm(kkn, id)
})

test("nomor telepon dan RT/RW dinormalkan", async () => {
  const id = key()
  await saveUmkm(kkn, id, isi(), 0, key())
  const u = await prisma.umkm.findUniqueOrThrow({ where: { id } })
  assert.deepEqual([u.whatsapp, u.rt, u.rw], ["6281200000002", "02", "03"])
})

test("kiriman ulang tidak menggandakan; perubahan orang lain menjadi konflik", async () => {
  const id = key(), klien = key()
  await saveUmkm(kkn, id, isi(), 0, klien)
  await saveUmkm(kkn, id, isi(), 0, klien) // respons pertama hilang, dikirim lagi
  assert.equal(await prisma.umkm.count(), 1)
  assert.equal(await prisma.product.count({ where: { deletedAt: null } }), 1)
  await saveUmkm(bos, id, isi({ businessName: "Versi bos" }), 2, key())
  await assert.rejects(saveUmkm(kkn, id, isi(), 2, klien), ConflictError)
  await saveUmkm(kkn, id, isi({ businessName: "Sengaja timpa" }), null, klien)
})

test("perubahan dari luar formulir (banner, produk) membuat formulir yang terbuka konflik, walau klien sama", async () => {
  const id = key(), klien = key()
  await saveUmkm(kkn, id, isi(), 0, klien)
  // Sama seperti setBannerAction dan aksi produk: revisi naik dan lastClientKey dikosongkan.
  await prisma.umkm.update({ where: { id }, data: { revision: { increment: 1 }, lastClientKey: null } })
  await assert.rejects(saveUmkm(kkn, id, isi(), 1, klien), ConflictError)
})

test("pertanyaan di tempat sampah tidak ikut formulir dan jawabannya tetap tersimpan", async () => {
  const q = await prisma.surveyQuestion.create({ data: { label: "Punya karyawan?", type: "YES_NO", options: [], categoryIds: [], sortOrder: 5000 } })
  const id = key()
  await saveUmkm(kkn, id, isi({ answers: { [q.id]: "Ya" } }), 0, key())
  await prisma.surveyQuestion.update({ where: { id: q.id }, data: { deletedAt: new Date(), isActive: false } })
  assert.equal((await pertanyaanAktif()).some((x) => x.id === q.id), false)
  // Formulir disimpan ulang tanpa jawaban itu: jawaban lama tidak boleh hilang.
  const u = await prisma.umkm.findUniqueOrThrow({ where: { id } })
  await saveUmkm(kkn, id, isi({ answers: {} }), u.revision, key())
  assert.equal(await prisma.surveyAnswer.count({ where: { questionId: q.id } }), 1)
  await prisma.surveyAnswer.deleteMany({ where: { questionId: q.id } })
  await prisma.surveyQuestion.delete({ where: { id: q.id } })
})

test("RBAC: petugas hanya mengubah miliknya dan terkunci setelah dikirim", async () => {
  const id = key()
  await saveUmkm(kkn, id, isi(), 0, key())
  await assert.rejects(saveUmkm(kkn2, id, isi(), 1, key()), /tidak dapat Anda ubah/)
  assert.equal(await prisma.umkm.count({ where: adminWhere(kkn2, {}) }), 0)
  assert.equal(await prisma.umkm.count({ where: adminWhere(kkn2, { enumerator: kkn.id, trash: "1" }) }), 0)
  await submitUmkm(kkn, id)
  await assert.rejects(saveUmkm(kkn, id, isi(), 1, key()), /tidak dapat Anda ubah/)
  await assert.rejects(reviewUmkm(kkn, id, { decision: "VERIFIED", notes: "", revision: 1 }), /tidak punya hak/)
  await assert.rejects(publishUmkm(kkn, id, DEFAULT_SETTINGS.criteria), /tidak punya hak/)
  assert.equal(can({ ...kkn, permissions: ["user.manage"] }, "user.manage"), false)
  assert.equal(canEditUmkm(bos, { enumeratorId: kkn.id, verificationStatus: "VERIFIED", deletedAt: null }), true)
})

test("alur verifikasi: revisi wajib beralasan, verified tidak otomatis terbit, riwayat tercatat", async () => {
  const id = key()
  await saveUmkm(kkn, id, isi(), 0, key())
  await submitUmkm(kkn, id)
  await assert.rejects(reviewUmkm(bos, id, { decision: "REVISION", notes: "", revision: 1 }), /alasan/)
  await reviewUmkm(bos, id, { decision: "REVISION", notes: "Foto buram", revision: 1 })
  const { revision } = await saveUmkm(kkn, id, isi(), 1, key())
  const { submittedAt } = await submitUmkm(kkn, id)
  assert.deepEqual((await prisma.umkm.findUniqueOrThrow({ where: { id } })).submittedAt, submittedAt)
  await assert.rejects(reviewUmkm(bos, id, { decision: "VERIFIED", notes: "", revision: 1 }), /sudah berubah/)
  await reviewUmkm(bos, id, { decision: "VERIFIED", notes: "", revision })
  assert.equal((await listPublic({}, 1)).total, 0)
  await assert.rejects(publishUmkm(bos, id, []), /kriteria/)
  await publishUmkm(bos, id, DEFAULT_SETTINGS.criteria)
  assert.equal((await listPublic({}, 1)).total, 1)
  await hideUmkm(bos, id, "Diminta pemilik")
  assert.equal((await listPublic({}, 1)).total, 0)
  assert.equal(await prisma.verificationLog.count({ where: { umkmId: id } }), 6)
})

test("filter sedang buka mengikuti hari dan batas jam WIB sebelum paginasi", async () => {
  const malam = await sampaiTerbit(isi({ openDays: ["Senin"], openTime: "20:00", closeTime: "02:00" }))
  const pagi = await sampaiTerbit(isi({ openDays: ["Selasa"], openTime: "01:00", closeTime: "09:00" }))
  await sampaiTerbit(isi({ openDays: ["Selasa"] }))
  const cari = (jam: string, page = 1) => listPublic({ status: "open" }, page, 1, new Date(jam + "+07:00"))
  assert.equal((await cari("2026-12-21T20:00")).items[0].id, malam.id)
  const lewatTengahMalam = await cari("2026-12-22T01:00")
  assert.equal(lewatTengahMalam.total, 2)
  assert.notEqual(lewatTengahMalam.items[0].id, (await cari("2026-12-22T01:00", 2)).items[0].id)
  assert.equal((await cari("2026-12-22T02:00")).items[0].id, pagi.id)
  assert.equal((await cari("2026-12-22T09:00")).total, 0)
})

test("data privat tidak pernah keluar walau semua persetujuan diberikan", async () => {
  const u = await sampaiTerbit(isi())
  const keluar = JSON.stringify([await getPublic(u.slug), await listPublic({}, 1), await listPins(), await listPublicProducts({}, 1)])
  for (const rahasia of ["6281200000001", "6281200000003", "1234567890123", "KENDALA-RAHASIA", "CATATAN-RAHASIA", "nibStatus", "15000"]) {
    assert.ok(!keluar.includes(rahasia), `${rahasia} bocor`)
  }
  assert.ok(keluar.includes("6281200000002") && keluar.includes("ALAMAT-RAHASIA"))
})

test("tiap persetujuan berdiri sendiri; hanya PROFILE berarti sisanya tersembunyi", async () => {
  const foto = await saveImage(await sharp({ create: { width: 20, height: 20, channels: 3, background: "red" } }).png().toBuffer())
  const gambar = { ...foto, altText: "" }
  const u = await sampaiTerbit(isi({
    consents: { ...EMPTY_UMKM.consents, PROFILE: true, ADMIN_DATA: true }, landmark: "PATOKAN-RAHASIA",
    images: [{ ...gambar, imageType: "MAIN" }], products: [{ ...emptyProduct(), name: "Nasi", images: [gambar] }],
  }))
  const keluar = JSON.stringify([await getPublic(u.slug), await listPublic({}, 1), await listPublicProducts({}, 1)])
  for (const r of ["6281200000002", "ALAMAT-RAHASIA", "PATOKAN-RAHASIA", "NAMA-RAHASIA", "instagram", "-7.3", foto.key, '"rt":"02"']) assert.ok(!keluar.includes(r), `${r} bocor`)
  assert.equal((await listPins()).length, 0)
  assert.equal((await listPublic({ area: "03-02" }, 1)).total, 0, "filter RT membuka lokasi")
  assert.equal((await listPublic({ area: "03" }, 1)).total, 1)
})

test("mencabut persetujuan profil langsung menarik data dari publik", async () => {
  const u = await sampaiTerbit(isi())
  await saveUmkm(bos, u.id, isi({ consents: { ...semuaSetuju, PROFILE: false } }), u.revision, key())
  assert.equal(await getPublic(u.slug), null)
  assert.equal((await listPublicProducts({}, 1)).total, 0)
})

test("tanpa persetujuan profil tidak bisa terbit; kembali ke revisi menyembunyikan", async () => {
  await assert.rejects(sampaiTerbit(isi({ consents: { ...semuaSetuju, PROFILE: false } })), /belum menyetujui/)
  const u = await sampaiTerbit(isi())
  await reviewUmkm(bos, u.id, { decision: "REVISION", notes: "Cek ulang", revision: u.revision })
  assert.equal((await prisma.umkm.findUniqueOrThrow({ where: { id: u.id } })).publicationStatus, "HIDDEN")
})

test("produk tidak bisa dibajak ke UMKM lain; foto terhapus hanya bila tak dirujuk", async () => {
  const a = key(), b = key()
  const foto = { ...(await saveImage(await sharp({ create: { width: 9, height: 9, channels: 3, background: "blue" } }).png().toBuffer())), altText: "" }
  const va = isi({ images: [{ ...foto, imageType: "MAIN" }] })
  await saveUmkm(kkn, a, va, 0, key())
  await assert.rejects(saveUmkm(kkn2, b, isi({ products: va.products }), 0, key()), /tidak cocok/)
  assert.equal(await prisma.umkm.count(), 1)
  await saveUmkm(kkn2, b, isi({ images: [{ ...foto, imageType: "OTHER" }] }), 0, key())
  await saveUmkm(kkn2, b, isi(), 1, key())
  assert.ok(await readLocalImage(foto.key), "foto milik UMKM lain ikut terhapus")
  await saveUmkm(kkn, a, isi(), 1, key())
  assert.equal(await readLocalImage(foto.key), null)
})

test("foto dikodekan ulang, EXIF dibuang, file palsu ditolak", async () => {
  const jpg = await sharp({ create: { width: 3000, height: 10, channels: 3, background: "red" } }).withExif({ IFD0: { Copyright: "RAHASIA" } }).jpeg().toBuffer()
  const meta = await sharp((await readLocalImage((await saveImage(jpg)).key))!).metadata()
  assert.deepEqual([meta.format, meta.width, meta.exif], ["webp", 1600, undefined])
  await assert.rejects(saveImage(Buffer.from("<script>alert(1)</script>")))
  assert.equal(await readLocalImage("../../.env"), null)
})

test("setelah masuk hanya boleh kembali ke mode survei atau dashboard, bukan ke situs lain", () => {
  const id = "0b8f4a52-1c1d-4e57-9d0e-1f2a3b4c5d6e"
  assert.equal(tujuanMasuk("/survei"), "/survei")
  assert.equal(tujuanMasuk(`/survei/isi?id=${id}`), `/survei/isi?id=${id}`)
  assert.equal(tujuanMasuk(`/admin/umkm/${id}`), `/admin/umkm/${id}`)
  assert.equal(tujuanMasuk("/admin/umkm?q=kue&status=DRAFT"), "/admin/umkm?q=kue&status=DRAFT")
  for (const x of [null, "https://jahat.id", "//jahat.id", "/survei/../admin", "/survei@jahat.id", "/survei\n//jahat.id",
    "/admin//jahat.id", "/admin/../../x", "/admin\\jahat.id", "/admin@jahat.id", "/admin/x\n//jahat.id", "/administrator"]) assert.equal(tujuanMasuk(x), "/admin/dashboard")
})

test("daftar tugas di HP tidak memuat kontak, alamat, atau nama pemilik", async () => {
  const id = key()
  await saveUmkm(kkn, id, isi(), 0, key())
  await submitUmkm(kkn, id)
  const { revision } = await prisma.umkm.findUniqueOrThrow({ where: { id }, select: { revision: true } })
  await reviewUmkm(bos, id, { decision: "REVISION", notes: "Perlu foto tampak depan", revision })
  const b = await loadBekal({ ...kkn, name: "x" })
  assert.ok(b.tugas.length)
  assert.deepEqual(Object.keys(b.tugas[0]).sort(), ["id", "lengkap", "name", "rt", "rw", "status", "tayang"])
  assert.deepEqual(b.revisionNotes, { [id]: "Perlu foto tampak depan" })
  assert.deepEqual((await loadBekal({ ...kkn2, name: "y" })).revisionNotes, {})
})

test("validasi tautan", () => {
  assert.ok(urlValid("https://www.instagram.com/usaha", "INSTAGRAM"))
  for (const u of ["javascript:alert(1)", "http://instagram.com/x", "https://instagram.com.jahat.id/x", "https://a@instagram.com", "instagram"]) assert.ok(!urlValid(u, "INSTAGRAM"), u)
})

test("statistik dihitung dari data nyata dan autosave digabung di audit log", async () => {
  const id = key(), klien = key()
  await saveUmkm(kkn, id, isi(), 0, klien)
  await saveUmkm(kkn, id, isi({ brand: "A" }), 1, klien)
  await saveUmkm(kkn, id, isi({ brand: "B", landmark: "C" }), 2, klien)
  assert.equal(await prisma.auditLog.count({ where: { action: "UMKM_UPDATE" } }), 1)
  const s = await getStats(adminWhere(bos, {}))
  assert.equal(s.total, 1)
  assert.equal(s.verification.find((x) => x.key === "DRAFT")!.total, 1)
  assert.deepEqual(s.byArea, [{ name: "RW 03 / RT 02", total: 1 }])
})

test("jawaban survei tambahan dicocokkan dengan pertanyaan aktif, dan pertanyaan wajib menahan pengiriman", async () => {
  const pilih = await prisma.surveyQuestion.create({ data: { label: "Omzet per bulan", type: "SINGLE_CHOICE", options: ["< 5 juta", ">= 5 juta"], required: true, categoryIds: [] } })
  const mati = await prisma.surveyQuestion.create({ data: { label: "Lama", type: "SHORT_TEXT", options: [], isActive: false, categoryIds: [] } })
  const id = key()
  await saveUmkm(kkn, id, isi(), 0, key())
  await assert.rejects(submitUmkm(kkn, id), /Pertanyaan survei belum dijawab: Omzet per bulan/)
  await assert.rejects(saveUmkm(kkn, id, isi({ answers: { [pilih.id]: "karangan" } }), null, key()), /tidak sesuai/)
  await saveUmkm(kkn, id, isi({ answers: { [pilih.id]: ">= 5 juta", [mati.id]: "diselipkan", [key()]: "asing" } }), null, key())
  const a = await prisma.surveyAnswer.findMany({ where: { umkmId: id } })
  assert.deepEqual(a.map((x) => [x.questionId, x.value]), [[pilih.id, ">= 5 juta"]])
  await submitUmkm(kkn, id)
  // Jawaban internal tidak pernah ikut ke halaman publik.
  await reviewUmkm(bos, id, { decision: "VERIFIED", notes: "", revision: (await prisma.umkm.findUniqueOrThrow({ where: { id } })).revision })
  await publishUmkm(bos, id, DEFAULT_SETTINGS.criteria)
  const u = await prisma.umkm.findUniqueOrThrow({ where: { id } })
  assert.ok(!JSON.stringify(await getPublic(u.slug)).includes(">= 5 juta"))
})

test("seeder isian aman diulang, tidak menimpa perubahan admin, dan pertanyaan lama tetap di bawah", async () => {
  const lama = await prisma.surveyQuestion.create({ data: { label: "Pertanyaan lama", type: "SHORT_TEXT", options: [], categoryIds: [], sortOrder: 0 } })
  await seedFormulir()
  await prisma.surveyQuestion.update({ where: { systemKey: "brand" }, data: { label: "Nama merek" } })
  await seedFormulir()
  assert.equal(await prisma.surveyQuestion.count({ where: { systemKey: { not: null } } }), ISIAN_SISTEM.length)
  assert.equal((await prisma.surveyQuestion.findUniqueOrThrow({ where: { systemKey: "brand" } })).label, "Nama merek")
  const q = await prisma.surveyQuestion.findUniqueOrThrow({ where: { id: lama.id } })
  assert.equal(q.sortOrder, 1000)
  assert.equal(q.stepId, (await prisma.formStep.findUniqueOrThrow({ where: { key: "SURVEI" } })).id)
})

test("isian sistem bisa disembunyikan dan diatur wajib; langkah ikut menyesuaikan", async () => {
  await seedFormulir()
  const keu = await prisma.formStep.create({ data: { name: "Keuangan", sortOrder: 0 } })
  await prisma.$executeRawUnsafe(`UPDATE "FormStep" SET "sortOrder" = "sortOrder" * 10 + 10 WHERE "key" IS NOT NULL`)
  await prisma.formStep.update({ where: { id: keu.id }, data: { sortOrder: 15 } })
  const kuliner = await prisma.category.findFirstOrThrow()
  await prisma.surveyQuestion.create({ data: { label: "Omzet", type: "SHORT_TEXT", options: [], categoryIds: [kuliner.id], stepId: keu.id, required: true } })
  // Semua media sosial disembunyikan; nama pemilik tidak wajib; alamat disembunyikan.
  await prisma.surveyQuestion.updateMany({ where: { systemKey: { startsWith: "social." } }, data: { isActive: false } })
  await prisma.surveyQuestion.update({ where: { systemKey: "ownerName" }, data: { required: false } })
  await prisma.surveyQuestion.update({ where: { systemKey: "address" }, data: { isActive: false } })
  const [steps, questions] = await Promise.all([langkahForm(), pertanyaanAktif()])
  const nama = (c: string) => susunLangkah(steps, questions, c).map((l) => l.name)
  assert.deepEqual(nama(kuliner.id), ["Identitas", "Keuangan", "Lokasi", "Legalitas", "Produk", "Pemesanan", "Foto", "Survei", "Persetujuan", "Tinjau"])
  assert.deepEqual(nama("lain"), ["Identitas", "Lokasi", "Legalitas", "Produk", "Pemesanan", "Foto", "Survei", "Persetujuan", "Tinjau"])
  const l = susunLangkah(steps, questions, kuliner.id)
  assert.ok(!l.flatMap((x) => x.questions).some((q) => q.systemKey === "address"))
  const pesan = submitIssues({ ...EMPTY_UMKM, categoryId: kuliner.id }, questions)
  const teks = pesan.map((k) => k.message)
  assert.ok(!teks.includes("Nama pemilik belum diisi") && !teks.includes("Alamat lokasi usaha belum diisi"), teks.join("|"))
  assert.ok(teks.includes("Nama usaha belum diisi") && teks.includes("RW belum diisi"))
  // Isian wajib di langkah buatan admin menunjuk ke langkah itu.
  assert.equal(l[langkahUntuk(l, pesan.find((k) => k.message.includes("Omzet"))!.step)].name, "Keuangan")
  // Tanpa data isian (bekal offline lama) aturan bawaan tetap berlaku.
  assert.ok(submitIssues(EMPTY_UMKM).some((k) => k.message === "Alamat lokasi usaha belum diisi"))
})

test("produk yang terlupa bisa ditambah ke data terkirim, dan menunggu persetujuan bila UMKM sudah tayang", async () => {
  const u = await sampaiTerbit(isi())
  assert.ok(!canEditUmkm(kkn, u))
  assert.ok(canAddProduct(kkn, u))
  assert.ok(!canAddProduct(kkn2, u))
  assert.ok(needsProductReview(kkn, u))
  assert.ok(!needsProductReview(bos, u))
  await prisma.product.create({ data: { umkmId: u.id, name: "PRODUK-TERTAHAN", needsReview: true } })
  const tampil = async () => JSON.stringify([await getPublic(u.slug), await listPublicProducts({}, 1), await listPublic({}, 1)])
  assert.ok(!(await tampil()).includes("PRODUK-TERTAHAN"))
  await prisma.product.updateMany({ where: { name: "PRODUK-TERTAHAN" }, data: { needsReview: false } })
  assert.ok((await tampil()).includes("PRODUK-TERTAHAN"))
})

test("produk baru lewat formulir lengkap di UMKM tayang juga menunggu persetujuan", async () => {
  const u = await sampaiTerbit(isi())
  const ed = await prisma.user.create({ data: { name: "ed", email: "ed", passwordHash: "x", role: { create: { name: "EDITOR", description: "e", permissions: ["umkm.create", "umkm.editAll"] } } } })
  const editor: Actor = { id: ed.id, role: "EDITOR", permissions: ["umkm.create", "umkm.editAll"] }
  const lama = toForm(await prisma.umkm.findUniqueOrThrow({ where: { id: u.id }, include: umkmInclude }))
  const tambah = (nama: string) => [...lama.products, { ...emptyProduct(), name: nama, price: 1000 }]
  await saveUmkm(editor, u.id, { ...lama, products: tambah("PRODUK-EDITOR") }, null, key())
  const status = async (name: string) => (await prisma.product.findFirstOrThrow({ where: { name } })).needsReview
  assert.equal(await status("PRODUK-EDITOR"), true)
  assert.equal(await status("Nasi"), false) // produk lama tidak ikut tertahan
  assert.ok(!JSON.stringify(await getPublic(u.slug)).includes("PRODUK-EDITOR"))
  // Yang berhak menayangkan langsung tampil.
  const lagi = toForm(await prisma.umkm.findUniqueOrThrow({ where: { id: u.id }, include: umkmInclude }))
  await saveUmkm(bos, u.id, { ...lagi, products: [...lagi.products, { ...emptyProduct(), name: "PRODUK-BOS", price: 1000 }] }, null, key())
  assert.equal(await status("PRODUK-BOS"), false)
})

test("pilihan jawaban yang sudah dipakai tidak boleh dihapus atau diganti namanya", () => {
  const jawaban = ["B", ["A", "C"], "A"]
  assert.deepEqual(pilihanTerpakai(["A", "B", "C", "D"], ["A", "B", "C", "D", "E"], jawaban), []) // menambah boleh
  assert.deepEqual(pilihanTerpakai(["A", "B", "C", "D"], ["A", "B", "C"], jawaban), []) // D belum pernah dipilih
  assert.deepEqual(pilihanTerpakai(["A", "B", "C", "D"], ["A", "Bee", "D"], jawaban), ["B", "C"]) // ganti nama / hapus yang terpakai
})

test("angka tampil di website di dashboard sama dengan halaman publik", async () => {
  await sampaiTerbit(isi())
  await saveUmkm(kkn, key(), isi({ businessName: "Masih draft" }), 0, key())
  const s = await getStats({})
  const p = await listPublic({}, 1)
  assert.equal(s.total, 2)
  assert.equal(s.publicTotal, p.total)
  assert.equal(s.publicTotal, 1)
})

test("satu produk menyimpan dan menampilkan beberapa varian sesuai skema sistem", async () => {
  const u = await sampaiTerbit(isi({
    brand: "Merek Uji",
    products: [{ ...emptyProduct(), name: "Es Teh", variants: "Original, Extra Gula, Less Sugar" }],
  }))
  const pub = await getPublic(u.slug)
  const list = await listPublicProducts({}, 1)
  assert.deepEqual(pub?.products[0].variants, ["Original", "Extra Gula", "Less Sugar"])
  assert.deepEqual(list.items[0].variants, ["Original", "Extra Gula", "Less Sugar"])
  assert.equal(list.items[0].umkm.brand, "Merek Uji")
  assert.match(decodeURIComponent(waLink("6281200000002", "Es Teh", "Extra Gula")), /Es Teh \(pilihan: Extra Gula\)/)
})

test("foto kategori beranda hanya mengambil produk tayang yang menyetujui PRODUCT_PHOTO", async () => {
  const f1 = { ...(await saveImage(await sharp({ create: { width: 12, height: 12, channels: 3, background: "green" } }).png().toBuffer())), altText: "" }
  const f2 = { ...(await saveImage(await sharp({ create: { width: 12, height: 12, channels: 3, background: "yellow" } }).png().toBuffer())), altText: "" }
  await sampaiTerbit(isi({
    products: [
      { ...emptyProduct(), name: "Produk Boleh", images: [f1] },
      { ...emptyProduct(), name: "Produk Sembunyi", isPublished: false, images: [f2] },
    ],
  }))
  await sampaiTerbit(isi({
    consents: { ...semuaSetuju, PRODUCT_PHOTO: false },
    products: [{ ...emptyProduct(), name: "Tanpa Izin Foto", images: [f2] }],
  }))
  const fotos = await categoryProductPhotos([categoryId])
  assert.deepEqual(fotos[categoryId], [`/api/foto/${f1.key}`])
})

test("FAQ bawaan, validasi, penyimpanan di SiteSetting, dan izin faq.manage", async () => {
  assert.ok(can(bos, "faq.manage"))
  assert.ok(!can(kkn, "faq.manage"))
  assert.ok(can({ ...kkn, permissions: ["faq.manage"] }, "faq.manage"))

  const awal = await getFaqSettings()
  assert.equal(awal.title, DEFAULT_FAQ.title)
  assert.ok(awal.items.length >= 4)

  const custom = faqSettingsSchema.parse({
    title: "FAQ Pemesanan Uji",
    subtitle: "Panduan uji",
    items: [
      { id: "q1", category: "Cara Memesan", question: "Bagaimana cara memesan?", answer: "Klik tombol pesan lewat WhatsApp.", isPublished: true, isExpanded: true },
      { id: "q2", category: "Pembayaran", question: "Apakah menerima QRIS?", answer: "Ya, sesuai UMKM masing-masing.", isPublished: false, isExpanded: false },
    ],
  })
  await prisma.siteSetting.upsert({ where: { key: "faq" }, update: { value: custom }, create: { key: "faq", value: custom } })
  const tersimpan = await getFaqSettings()
  assert.equal(tersimpan.title, "FAQ Pemesanan Uji")
  assert.equal(tersimpan.items.length, 2)
  assert.equal(tersimpan.items.filter((i) => i.isPublished).length, 1)
})

test("impor akun dari CSV: login dengan NIM, sandi sementara wajib diganti, peran DPL hanya melihat", async () => {
  const { execFileSync } = await import("node:child_process")
  const { mkdtempSync, writeFileSync, readdirSync, readFileSync } = await import("node:fs")
  const { tmpdir } = await import("node:os")
  const path = await import("node:path")
  const bcrypt = (await import("bcryptjs")).default
  const { findLoginUser, loginKey } = await import("../src/lib/login-lock")
  const { parseCsv } = await import("../prisma/impor-akun")

  assert.deepEqual(parseCsv('a,b\r\n"Nama, S.AP., M.AP",""""\n\n'), [["a", "b"], ["Nama, S.AP., M.AP", '"']])

  const dir = mkdtempSync(path.join(tmpdir(), "impor-"))
  const csv = path.join(dir, "tim.csv")
  const akar = path.resolve(import.meta.dirname, "..")
  const jalan = () => execFileSync(path.join(akar, "node_modules/.bin/tsx"), [path.join(akar, "prisma/impor-akun.ts"), csv], { cwd: dir, env: process.env, encoding: "utf8", stdio: "pipe" })

  // Satu baris salah: tidak ada akun yang dibuat sama sekali.
  writeFileSync(csv, "nomor_induk,nama,program_studi,peran\n202311420029,Allan,TI,mahasiswa\n12ab,X,TI,dosen\n")
  assert.throws(jalan)
  assert.equal(await prisma.user.count({ where: { username: { not: null } } }), 0)

  writeFileSync(csv, 'nomor_induk,nama,program_studi,peran\n2861779680130122,"Dosen, S.AP., M.AP",,dpl\n202311420029,Allan  B,TI,mahasiswa\n')
  assert.match(jalan(), /2 dibuat/)
  const sandi = parseCsv(readFileSync(path.join(dir, "data-akun", readdirSync(path.join(dir, "data-akun"))[0]), "utf8"))
  assert.equal(sandi.length, 3)

  const mhs = await prisma.user.findUniqueOrThrow({ where: { username: "202311420029" }, include: { role: true } })
  assert.equal(mhs.name, "Allan B")
  assert.equal(mhs.role.name, "ADMIN_KKN")
  assert.ok(mhs.mustChangePassword)
  assert.ok(await bcrypt.compare(sandi.find((r) => r[0] === "202311420029")![4], mhs.passwordHash))
  const dpl = await prisma.user.findUniqueOrThrow({ where: { username: "2861779680130122" }, include: { role: true } })
  assert.equal(dpl.name, "Dosen, S.AP., M.AP")
  assert.deepEqual(dpl.role.permissions, ["umkm.viewAll", "report.view"])
  assert.ok(!canEditUmkm({ id: dpl.id, role: dpl.role.name, permissions: dpl.role.permissions }, { enumeratorId: mhs.id, verificationStatus: "DRAFT", deletedAt: null }))

  // Login dengan NIM menemukan akun yang sama, dan kunci gagal-login dihitung per akun (email), bukan per teks yang diketik.
  assert.equal((await findLoginUser("202311420029"))?.id, mhs.id)
  assert.equal(await loginKey("202311420029"), mhs.email)
  assert.equal(await loginKey("999999999"), "999999999")

  // Dijalankan ulang: akun yang ada dilewati, sandinya tidak berubah.
  assert.match(jalan(), /0 dibuat/)
  assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: mhs.id } })).passwordHash, mhs.passwordHash)
})

test("pesan WhatsApp dari detail produk memuat tiap varian dengan jumlahnya dan perkiraan total", () => {
  const teks = (o: Parameters<typeof waPesanan>[1]) => decodeURIComponent(new URL(waPesanan("6281200000002", o)).searchParams.get("text")!)
  // Satu varian: baris Pilihan + Jumlah.
  const pesan = teks({ produk: "Es Teh", items: [{ varian: "Less Sugar", jumlah: 3 }], satuan: "gelas", harga: 5000 })
  assert.match(pesan, /Saya ingin memesan:/)
  assert.match(pesan, /- Pilihan: Less Sugar/)
  assert.match(pesan, /- Jumlah: 3 gelas/)
  assert.match(pesan, /- Perkiraan total: Rp 15\.000 \(3 x Rp 5\.000\)/)
  // Beberapa varian: tiap varian berjumlah > 0 dirinci, yang 0 diabaikan, lalu total jumlah.
  const banyak = teks({ produk: "Es Teh", satuan: "gelas", harga: 5000, items: [
    { varian: "Less Sugar", jumlah: 2 }, { varian: "Normal", jumlah: 0 }, { varian: "Extra Manis", jumlah: 1 },
  ] })
  assert.match(banyak, /- Pesanan:\n {3}• Less Sugar: 2 gelas\n {3}• Extra Manis: 1 gelas\n- Total jumlah: 3 gelas/)
  assert.ok(!banyak.includes("Normal") && !banyak.includes("Pilihan"))
  assert.match(banyak, /- Perkiraan total: Rp 15\.000 \(3 x Rp 5\.000\)/)
  // Tanpa harga tidak ada total; produk habis menanyakan stok.
  const tanya = teks({ produk: "Kue", items: [{ jumlah: 1 }], harga: null, habis: true })
  assert.ok(!tanya.includes("Perkiraan total") && !tanya.includes("Pilihan"))
  assert.match(tanya, /- Jumlah: 1\n/)
  assert.match(tanya, /menanyakan stok/)
})
