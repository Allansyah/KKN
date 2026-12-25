import Image from "next/image"
import Link from "next/link"
import { ClipboardCheck, Pencil, Plus, SearchX, Smartphone, Star } from "lucide-react"
import { query } from "@/components/list-tools"
import { LocalDrafts } from "@/features/survei/components/local-drafts"
import { adminWhere, areaOptions } from "@/features/umkm/umkm.service"
import { requireUser } from "@/lib/auth"
import { can, canEditUmkm } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { flat, pageNo, type SearchParams } from "@/lib/search-params"
import { UmkmToolbar } from "./umkm-toolbar"
import "./umkm-list.css"

const PER = 10

const VERIFY_BADGE = {
  DRAFT: { label: "Draf", cls: "st-draft" },
  PENDING: { label: "Menunggu", cls: "st-pending" },
  REVISION: { label: "Revisi", cls: "st-revision" },
  VERIFIED: { label: "Terverifikasi", cls: "st-verified" },
  REJECTED: { label: "Ditolak", cls: "st-rejected" },
} as const

const PUB_BADGE = {
  UNPUBLISHED: { label: "Draf", cls: "pub-unpublished" },
  PUBLISHED: { label: "Tayang", cls: "pub-published" },
  HIDDEN: { label: "Tersembunyi", cls: "pub-hidden" },
} as const

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return "UM"
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser()
  const f = await flat(searchParams)
  const page = pageNo(f)
  const canVerify = can(user, "umkm.verify")
  const canCreate = can(user, "umkm.create")
  const canDelete = can(user, "umkm.delete")

  const baseScope = adminWhere(user, {})
  const where = adminWhere(user, f)

  const [total, rows, allCount, verifiedCount, pendingCount, featuredCount, trashCount, categories, areaOpts] = await Promise.all([
    prisma.umkm.count({ where }),
    prisma.umkm.findMany({
      where,
      skip: (page - 1) * PER,
      take: PER,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      include: {
        category: { select: { name: true } },
        images: {
          where: { imageType: { not: "BANNER" } },
          orderBy: { sortOrder: "asc" },
          select: { imageUrl: true, imageType: true },
        },
        _count: { select: { products: { where: { deletedAt: null } } } },
      },
    }),
    prisma.umkm.count({ where: baseScope }),
    prisma.umkm.count({ where: { ...baseScope, verificationStatus: "VERIFIED" } }),
    prisma.umkm.count({ where: { ...baseScope, verificationStatus: "PENDING" } }),
    prisma.umkm.count({ where: { ...baseScope, isFeatured: true } }),
    canDelete ? prisma.umkm.count({ where: adminWhere(user, { trash: "1" }) }) : Promise.resolve(0),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    areaOptions(baseScope, false),
  ])

  const last = Math.max(1, Math.ceil(total / PER))
  const curPage = Math.min(page, last)
  const start = total === 0 ? 0 : (curPage - 1) * PER + 1
  const end = Math.min(curPage * PER, total)

  const pageHref = (n: number) => "/admin/umkm" + query(f, { page: n === 1 ? undefined : String(n) })

  return (
    <div className="umkm-page">
      <header className="umkm-head">
        <div>
          <h1>Data UMKM</h1>
          <p>Kelola seluruh data usaha terdaftar, status verifikasi, publikasi katalog, dan UMKM unggulan.</p>
        </div>

        <div className="umkm-head-actions">
          {canCreate && (
            <Link href="/survei" prefetch={false} className="umkm-btn-queue" title="Tampilan survei khusus perangkat mobile (mendukung offline)">
              <Smartphone size={16} aria-hidden="true" />
              <span>Mode Survei</span>
            </Link>
          )}
          {canVerify && (
            <Link href="/admin/verifikasi" className="umkm-btn-queue">
              <ClipboardCheck size={16} aria-hidden="true" />
              <span>Antrean Verifikasi</span>
              <b>{pendingCount}</b>
            </Link>
          )}
          {canCreate && (
            <Link href="/admin/umkm/baru" prefetch={false} className="umkm-btn-add">
              <Plus size={16} aria-hidden="true" />
              <span>Tambah UMKM</span>
            </Link>
          )}
        </div>
      </header>

      <div className="empty:hidden">
        <LocalDrafts userId={user.id} />
      </div>

      <UmkmToolbar
        filter={f}
        counts={{
          all: allCount,
          verified: verifiedCount,
          pending: pendingCount,
          featured: featuredCount,
          trash: trashCount,
        }}
        shown={rows.length}
        categories={categories.map((c) => ({ value: c.id, label: c.name }))}
        rwOptions={areaOpts}
        canDelete={canDelete}
      />

      <section className="umkm-table-card" aria-label="Daftar Data UMKM">
        {!rows.length ? (
          <div className="umkm-empty">
            <SearchX size={30} aria-hidden="true" />
            <h2>Tidak ada data UMKM</h2>
            <p>Ubah filter pencarian, atau mulai tambahkan data UMKM baru.</p>
          </div>
        ) : (
          <>
            {/* Tabel Desktop */}
            <div className="umkm-table-scroll">
              <table className="umkm-table">
                <thead>
                  <tr>
                    <th>Usaha &amp; Pemilik</th>
                    <th>Kategori</th>
                    <th>Wilayah</th>
                    <th>Produk</th>
                    <th>Status</th>
                    <th>Publikasi</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((u) => {
                    const photo = u.images.find((i) => i.imageType === "MAIN") ?? u.images[0]
                    const v = VERIFY_BADGE[u.verificationStatus]
                    const p = PUB_BADGE[u.publicationStatus]
                    const isPending = u.verificationStatus === "PENDING"

                    return (
                      <tr key={u.id} className={isPending ? "is-pending" : undefined}>
                        <td>
                          <div className="umkm-biz-cell">
                            <span className="umkm-thumb" aria-hidden="true">
                              {photo ? (
                                <Image src={photo.imageUrl} alt="" fill sizes="40px" />
                              ) : (
                                initials(u.businessName)
                              )}
                            </span>
                            <div className="umkm-biz-text">
                              <Link href={`/admin/umkm/${u.id}`} className="umkm-biz-name">
                                {u.businessName}
                                {u.isFeatured && <Star size={13} className="umkm-featured-mark" aria-label="Unggulan" />}
                              </Link>
                              <span className="umkm-biz-owner">{u.ownerName ?? "Pemilik belum diisi"}</span>
                            </div>
                          </div>
                        </td>
                        <td>{u.category?.name ?? "-"}</td>
                        <td className="umkm-rw">{u.rw ? `RW ${u.rw}` : "-"}</td>
                        <td className="umkm-num">{u._count.products}</td>
                        <td>
                          <span className={`umkm-pill ${v.cls}`}>{v.label}</span>
                        </td>
                        <td>
                          <span className={`umkm-pill ${p.cls}`}>{p.label}</span>
                        </td>
                        <td>
                          <div className="umkm-row-actions">
                            {canEditUmkm(user, u) && (
                              <Link
                                href={`/admin/umkm/${u.id}/edit`}
                                className="umkm-edit-btn"
                                aria-label={`Edit ${u.businessName}`}
                              >
                                <Pencil size={13} aria-hidden="true" />
                                <span>Edit</span>
                              </Link>
                            )}
                            <Link
                              href={`/admin/umkm/${u.id}`}
                              className={`umkm-inspect-btn ${isPending ? "is-urgent" : ""}`}
                              aria-label={`Periksa ${u.businessName}`}
                            >
                              Periksa
                            </Link>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Daftar Kartu Mobile / Tablet */}
            <ul className="umkm-mobile-list">
              {rows.map((u) => {
                const photo = u.images.find((i) => i.imageType === "MAIN") ?? u.images[0]
                const v = VERIFY_BADGE[u.verificationStatus]
                const p = PUB_BADGE[u.publicationStatus]
                const isPending = u.verificationStatus === "PENDING"

                return (
                  <li key={u.id} className={`umkm-mobile-item ${isPending ? "is-pending" : ""}`}>
                    <div className="umkm-biz-cell">
                      <span className="umkm-thumb" aria-hidden="true">
                        {photo ? (
                          <Image src={photo.imageUrl} alt="" fill sizes="40px" />
                        ) : (
                          initials(u.businessName)
                        )}
                      </span>
                      <div className="umkm-biz-text">
                        <Link href={`/admin/umkm/${u.id}`} className="umkm-biz-name">
                          {u.businessName}
                          {u.isFeatured && <Star size={13} className="umkm-featured-mark" aria-label="Unggulan" />}
                        </Link>
                        <span className="umkm-biz-owner">{u.ownerName ?? "Pemilik belum diisi"}</span>
                      </div>
                    </div>

                    <div className="umkm-mobile-meta">
                      <span>{u.category?.name ?? "Tanpa kategori"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{u.rw ? `RW ${u.rw}` : "Wilayah belum diisi"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{u._count.products} produk</span>
                    </div>

                    <div className="umkm-mobile-foot">
                      <div className="umkm-mobile-badges">
                        <span className={`umkm-pill ${v.cls}`}>{v.label}</span>
                        <span className={`umkm-pill ${p.cls}`}>{p.label}</span>
                      </div>
                      <div className="umkm-row-actions">
                        {canEditUmkm(user, u) && (
                          <Link
                            href={`/admin/umkm/${u.id}/edit`}
                            className="umkm-edit-btn"
                            aria-label={`Edit ${u.businessName}`}
                          >
                            <Pencil size={13} aria-hidden="true" />
                            <span>Edit</span>
                          </Link>
                        )}
                        <Link
                          href={`/admin/umkm/${u.id}`}
                          className={`umkm-inspect-btn ${isPending ? "is-urgent" : ""}`}
                          aria-label={`Periksa ${u.businessName}`}
                        >
                          Periksa
                        </Link>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}

        <footer className="umkm-table-foot">
          <span>
            {total === 0
              ? "Menampilkan 0 dari 0 UMKM terdaftar"
              : `Menampilkan ${start}–${end} dari ${total} UMKM terdaftar`}
          </span>

          <nav className="umkm-pager" aria-label="Navigasi halaman Data UMKM">
            {curPage > 1 ? (
              <Link href={pageHref(curPage - 1)} className="umkm-pager-btn">
                Sebelumnya
              </Link>
            ) : (
              <span aria-disabled="true" className="umkm-pager-btn">
                Sebelumnya
              </span>
            )}

            <span className="umkm-pager-index">{curPage} / {last}</span>

            {curPage < last ? (
              <Link href={pageHref(curPage + 1)} className="umkm-pager-btn">
                Berikutnya
              </Link>
            ) : (
              <span aria-disabled="true" className="umkm-pager-btn">
                Berikutnya
              </span>
            )}
          </nav>
        </footer>
      </section>
    </div>
  )
}
