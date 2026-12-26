import Image from "next/image"
import Link from "next/link"
import { Archive, Check, ExternalLink, Globe, Pencil, Plus, SearchX, Star, Tag } from "lucide-react"
import type { Prisma } from "@prisma/client"
import { approveProductAction } from "@/features/produk/produk.actions"
import { ActionButton } from "@/components/admin/action-button"
import { ProductDialog } from "@/features/produk/components/product-dialog"
import { PUBLIC_PRODUCT, PUBLIC_WHERE } from "@/features/publik/publik.service"
import { query } from "@/components/list-tools"
import { requireUser } from "@/lib/auth"
import { rupiah } from "@/lib/format"
import { can, canAddProduct, canEditUmkm, needsProductReview } from "@/lib/permissions"
import { prisma } from "@/lib/prisma"
import { adminWhere, toProductForm } from "@/features/umkm/umkm.service"
import { flat, pageNo, type SearchParams } from "@/lib/search-params"
import { ProdukToolbar } from "./produk-toolbar"
import "./produk-list.css"

const PER = 10

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return "PR"
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

function sevenDaysAgoDate() {
  const now = new Date()
  return new Date(now.getTime() - 7 * 24 * 60 * 60_000)
}

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser()
  const f = await flat(searchParams)
  const page = pageNo(f)
  const cakupan = adminWhere(user, {})
  const setuju = can(user, "umkm.publish")

  const activeTab =
    f.status === "review"
      ? "review"
      : ["tayang", "empty-price", "review"].includes(f.tab ?? "")
        ? f.tab!
        : ""
  const q = f.q?.trim() ?? ""
  const categoryId = f.category?.trim() ?? ""
  const pubFilter = ["tayang", "draf", "review", "hidden"].includes(f.pub ?? "") ? f.pub! : ""

  const baseWhere: Prisma.ProductWhereInput = { deletedAt: null, umkm: cakupan }
  const tayangWhere: Prisma.ProductWhereInput = {
    ...PUBLIC_PRODUCT,
    umkm: { AND: [cakupan, PUBLIC_WHERE] },
  }

  const filterClauses: Prisma.ProductWhereInput[] = [baseWhere]

  if (activeTab === "tayang") filterClauses.push(tayangWhere)
  else if (activeTab === "empty-price") filterClauses.push({ price: null })
  else if (activeTab === "review") filterClauses.push({ needsReview: true })

  if (f.kind === "PRODUCT" || f.kind === "SERVICE") filterClauses.push({ kind: f.kind })
  if (categoryId) filterClauses.push({ umkm: { categoryId } })

  if (pubFilter === "tayang") {
    filterClauses.push(tayangWhere)
  } else if (pubFilter === "review") {
    filterClauses.push({ needsReview: true })
  } else if (pubFilter === "hidden") {
    filterClauses.push({ isPublished: false })
  } else if (pubFilter === "draf") {
    filterClauses.push({
      isPublished: true,
      needsReview: false,
      NOT: tayangWhere,
    })
  }

  if (q) {
    filterClauses.push({
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { category: { contains: q, mode: "insensitive" } },
        { umkm: { businessName: { contains: q, mode: "insensitive" } } },
        { umkm: { ownerName: { contains: q, mode: "insensitive" } } },
      ],
    })
  }

  const where: Prisma.ProductWhereInput = { AND: filterClauses }
  const sevenDaysAgo = sevenDaysAgoDate()

  const [
    total,
    rows,
    allCount,
    publicCount,
    emptyPriceCount,
    reviewCount,
    weekCount,
    categories,
    umkmList,
  ] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      skip: (page - 1) * PER,
      take: PER,
      orderBy: [{ needsReview: "desc" }, { updatedAt: "desc" }, { id: "asc" }],
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        umkm: {
          include: {
            category: { select: { name: true } },
            consents: { where: { isGranted: true }, select: { consentType: true } },
          },
        },
      },
    }),
    prisma.product.count({ where: baseWhere }),
    prisma.product.count({ where: tayangWhere }),
    prisma.product.count({ where: { ...baseWhere, price: null } }),
    prisma.product.count({ where: { ...baseWhere, needsReview: true } }),
    prisma.product.count({ where: { ...baseWhere, createdAt: { gte: sevenDaysAgo } } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.umkm.findMany({
      where: {
        AND: [cakupan, can(user, "umkm.editAll") ? {} : { enumeratorId: user.id, verificationStatus: { not: "REJECTED" } }],
      },
      select: {
        id: true,
        businessName: true,
        enumeratorId: true,
        verificationStatus: true,
        publicationStatus: true,
        deletedAt: true,
      },
      orderBy: { businessName: "asc" },
    }),
  ])

  const pilihan = umkmList
    .filter((u) => canAddProduct(user, u))
    .map((u) => ({ id: u.id, name: u.businessName, review: needsProductReview(user, u) }))

  const publicPct = allCount > 0 ? Math.round((publicCount / allCount) * 100) : 0
  const last = Math.max(1, Math.ceil(total / PER))
  const curPage = Math.min(page, last)
  const start = total === 0 ? 0 : (curPage - 1) * PER + 1
  const end = Math.min(curPage * PER, total)

  const pageHref = (n: number) => "/admin/produk" + query(f, { page: n === 1 ? undefined : String(n) })

  return (
    <div className="prd-page">
      <header className="prd-head">
        <div>
          <h1>Produk UMKM</h1>
          <p>Pantau daftar produk dan jasa dari seluruh UMKM terdaftar, kelengkapan harga, serta status tayangnya.</p>
        </div>

        <div className="prd-head-actions">
          <Link href="/produk" target="_blank" rel="noopener noreferrer" className="prd-btn-outline">
            <ExternalLink size={15} aria-hidden="true" />
            <span>Lihat Katalog Publik</span>
          </Link>

          {pilihan.length > 0 && (
            <ProductDialog umkm={pilihan}>
              <button type="button" className="prd-btn-add">
                <Plus size={16} aria-hidden="true" />
                <span>Tambah Produk</span>
              </button>
            </ProductDialog>
          )}
        </div>
      </header>

      <section className="prd-kpi-grid" aria-label="Ringkasan produk UMKM">
        <article className="prd-kpi-card">
          <div className="prd-kpi-copy">
            <span className="prd-kpi-label">Total Produk &amp; Jasa</span>
            <strong className="prd-kpi-value">{allCount.toLocaleString("id-ID")}</strong>
            <span className={`prd-kpi-note ${weekCount > 0 ? "is-success" : ""}`}>
              {weekCount > 0 ? `+${weekCount.toLocaleString("id-ID")} produk minggu ini` : "Terdaftar dari seluruh UMKM"}
            </span>
          </div>
          <div className="prd-kpi-icon is-blue" aria-hidden="true">
            <Archive size={20} />
          </div>
        </article>

        <article className="prd-kpi-card">
          <div className="prd-kpi-copy">
            <span className="prd-kpi-label">Tayang di Katalog</span>
            <strong className="prd-kpi-value">{publicCount.toLocaleString("id-ID")}</strong>
            <span className="prd-kpi-note">{publicPct}% siap diakses publik</span>
          </div>
          <div className="prd-kpi-icon is-green" aria-hidden="true">
            <Globe size={20} />
          </div>
        </article>

        <article className="prd-kpi-card">
          <div className="prd-kpi-copy">
            <span className="prd-kpi-label">Harga Belum Diisi</span>
            <strong className="prd-kpi-value">{emptyPriceCount.toLocaleString("id-ID")}</strong>
            <span className={`prd-kpi-note ${emptyPriceCount > 0 ? "is-warning" : "is-success"}`}>
              {emptyPriceCount > 0 ? "Perlu dilengkapi petugas" : "Seluruh harga sudah lengkap"}
            </span>
          </div>
          <div className="prd-kpi-icon is-amber" aria-hidden="true">
            <Tag size={20} />
          </div>
        </article>
      </section>

      <ProdukToolbar
        state={{ tab: activeTab, q, category: categoryId, pub: pubFilter, kind: f.kind === "SERVICE" || f.kind === "PRODUCT" ? f.kind : "" }}
        counts={{
          all: allCount,
          publicCount,
          emptyPrice: emptyPriceCount,
          review: reviewCount,
        }}
        shown={rows.length}
        categories={categories.map((c) => ({ value: c.id, label: c.name }))}
      />

      <section className="prd-table-card" aria-label="Daftar Produk UMKM">
        {!rows.length ? (
          <div className="prd-empty">
            <SearchX size={30} aria-hidden="true" />
            <h2>Tidak ada produk</h2>
            <p>Ubah filter pencarian, atau tambahkan produk baru pada UMKM terdaftar.</p>
          </div>
        ) : (
          <>
            <div className="prd-table-scroll">
              <table className="prd-table">
                <thead>
                  <tr>
                    <th>Produk</th>
                    <th>UMKM &amp; Pemilik</th>
                    <th>Kategori</th>
                    <th>Harga</th>
                    <th>Publikasi</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => {
                    const thumb = p.images[0]
                    const consents = new Set(p.umkm.consents.map((c) => c.consentType))
                    const isLive =
                      p.isPublished &&
                      !p.needsReview &&
                      p.umkm.publicationStatus === "PUBLISHED" &&
                      p.umkm.verificationStatus === "VERIFIED" &&
                      consents.has("PROFILE")
                    const pubMeta = !p.isPublished
                      ? { label: "Disembunyikan", cls: "pub-hidden" }
                      : p.needsReview
                        ? { label: "Menunggu", cls: "pub-review" }
                        : isLive
                          ? { label: "Tayang", cls: "pub-tayang" }
                          : { label: "Draf", cls: "pub-draf" }
                    const canEdit = canEditUmkm(user, p.umkm)
                    const priceEmpty = p.price === null
                    const needsAttention = priceEmpty || p.needsReview

                    const photoMeta = !p.images.length
                      ? "Tanpa foto produk"
                      : consents.has("PRODUCT_PHOTO") && consents.has("PROFILE")
                        ? "Foto publik"
                        : "Foto internal"
                    const unitMeta = p.priceUnit ? `Per ${p.priceUnit}` : p.variants[0] || ""
                    const subText = [unitMeta, photoMeta].filter(Boolean).join(" · ")
                    const ownerMeta = [p.umkm.ownerName, p.umkm.rw && `RW ${p.umkm.rw}`].filter(Boolean).join(" · ")
                    const catLabel = p.umkm.category?.name ?? p.category ?? "-"

                    return (
                      <tr key={p.id} className={needsAttention ? "is-attention" : undefined}>
                        <td>
                          <div className="prd-item-cell">
                            <span className="prd-thumb" aria-hidden="true">
                              {thumb ? (
                                <Image src={thumb.imageUrl} alt="" fill sizes="40px" />
                              ) : (
                                initials(p.name)
                              )}
                            </span>
                            <div className="prd-item-text">
                              <span className="prd-item-name">
                                {p.name}
                                {p.isFeatured && <Star size={13} className="prd-star-mark" aria-label="Unggulan" />}
                              </span>
                              <span className="prd-item-sub">{subText}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="prd-owner-cell">
                            <Link href={`/admin/umkm/${p.umkmId}`} className="prd-umkm-link">
                              {p.umkm.businessName}
                            </Link>
                            <span className="prd-owner-sub">{ownerMeta || "Pemilik belum diisi"}</span>
                          </div>
                        </td>
                        <td>{catLabel}</td>
                        <td>
                          {priceEmpty ? (
                            <span className="prd-price-empty">Belum diisi</span>
                          ) : (
                            <span className="prd-price">
                              {rupiah(p.price!)}
                              {!p.showPrice && <small className="prd-price-hidden">internal</small>}
                            </span>
                          )}
                        </td>
                        <td>
                          <span className={`prd-pill ${pubMeta.cls}`}>{pubMeta.label}</span>
                        </td>
                        <td>
                          <div className="prd-row-actions">
                            {setuju && p.needsReview && (
                              <ActionButton
                                variant="ghost"
                                className="prd-action-btn is-approve"
                                aria-label={`Setujui ${p.name}`}
                                action={approveProductAction.bind(null, p.id)}
                                success="Produk disetujui."
                              >
                                <Check size={14} />
                                Setujui
                              </ActionButton>
                            )}

                            {canEdit ? (
                              <ProductDialog product={toProductForm(p)} umkm={[{ id: p.umkmId, name: p.umkm.businessName }]}>
                                <button
                                  type="button"
                                  className={`prd-action-btn${priceEmpty ? " is-urgent" : ""}`}
                                  aria-label={`Edit ${p.name}`}
                                >
                                  <Pencil size={13} aria-hidden="true" />
                                  <span>Edit</span>
                                </button>
                              </ProductDialog>
                            ) : (
                              <Link
                                href={`/admin/umkm/${p.umkmId}`}
                                className="prd-action-btn"
                                aria-label={`Lihat ${p.name}`}
                              >
                                <span>Lihat</span>
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <ul className="prd-mobile-list">
              {rows.map((p) => {
                const thumb = p.images[0]
                const consents = new Set(p.umkm.consents.map((c) => c.consentType))
                const isLive =
                  p.isPublished &&
                  !p.needsReview &&
                  p.umkm.publicationStatus === "PUBLISHED" &&
                  p.umkm.verificationStatus === "VERIFIED" &&
                  consents.has("PROFILE")
                const pubMeta = !p.isPublished
                  ? { label: "Disembunyikan", cls: "pub-hidden" }
                  : p.needsReview
                    ? { label: "Menunggu", cls: "pub-review" }
                    : isLive
                      ? { label: "Tayang", cls: "pub-tayang" }
                      : { label: "Draf", cls: "pub-draf" }
                const canEdit = canEditUmkm(user, p.umkm)
                const priceEmpty = p.price === null
                const needsAttention = priceEmpty || p.needsReview
                const catLabel = p.umkm.category?.name ?? p.category ?? "Tanpa kategori"

                return (
                  <li key={p.id} className={`prd-mobile-item${needsAttention ? " is-attention" : ""}`}>
                    <div className="prd-item-cell">
                      <span className="prd-thumb" aria-hidden="true">
                        {thumb ? (
                          <Image src={thumb.imageUrl} alt="" fill sizes="40px" />
                        ) : (
                          initials(p.name)
                        )}
                      </span>
                      <div className="prd-item-text">
                        <span className="prd-item-name">
                          {p.name}
                          {p.isFeatured && <Star size={13} className="prd-star-mark" aria-label="Unggulan" />}
                        </span>
                        <Link href={`/admin/umkm/${p.umkmId}`} className="prd-item-sub hover:underline">
                          {p.umkm.businessName}
                          {p.umkm.rw ? ` · RW ${p.umkm.rw}` : ""}
                        </Link>
                      </div>
                    </div>

                    <div className="prd-mobile-meta">
                      <span>{catLabel}</span>
                      <span aria-hidden="true">·</span>
                      {priceEmpty ? (
                        <span className="prd-price-empty">Harga belum diisi</span>
                      ) : (
                        <span className="prd-price">{rupiah(p.price!)}</span>
                      )}
                    </div>

                    <div className="prd-mobile-foot">
                      <div className="prd-mobile-badges">
                        <span className={`prd-pill ${pubMeta.cls}`}>{pubMeta.label}</span>
                      </div>

                      <div className="prd-row-actions">
                        {setuju && p.needsReview && (
                          <ActionButton
                            variant="ghost"
                            className="prd-action-btn is-approve"
                            aria-label={`Setujui ${p.name}`}
                            action={approveProductAction.bind(null, p.id)}
                            success="Produk disetujui."
                          >
                            <Check size={14} />
                            Setujui
                          </ActionButton>
                        )}
                        {canEdit ? (
                          <ProductDialog product={toProductForm(p)} umkm={[{ id: p.umkmId, name: p.umkm.businessName }]}>
                            <button
                              type="button"
                              className={`prd-action-btn${priceEmpty ? " is-urgent" : ""}`}
                              aria-label={`Edit ${p.name}`}
                            >
                              <Pencil size={13} aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                          </ProductDialog>
                        ) : (
                          <Link
                            href={`/admin/umkm/${p.umkmId}`}
                            className="prd-action-btn"
                            aria-label={`Lihat ${p.name}`}
                          >
                            <span>Lihat</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}

        <footer className="prd-table-foot">
          <span>
            {total === 0
              ? "Menampilkan 0 dari 0 produk terdaftar"
              : `Menampilkan ${start}–${end} dari ${total} produk terdaftar`}
          </span>

          <nav className="prd-pager" aria-label="Navigasi halaman Produk UMKM">
            {curPage > 1 ? (
              <Link href={pageHref(curPage - 1)} className="prd-pager-btn">
                Sebelumnya
              </Link>
            ) : (
              <span aria-disabled="true" className="prd-pager-btn">
                Sebelumnya
              </span>
            )}

            <span className="prd-pager-index">
              {curPage} / {last}
            </span>

            {curPage < last ? (
              <Link href={pageHref(curPage + 1)} className="prd-pager-btn">
                Berikutnya
              </Link>
            ) : (
              <span aria-disabled="true" className="prd-pager-btn">
                Berikutnya
              </span>
            )}
          </nav>
        </footer>
      </section>
    </div>
  )
}
