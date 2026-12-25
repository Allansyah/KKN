"use client"

import { useState } from "react"
import Link from "next/link"
import { BookOpenCheck, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Pencil, Plus, Search } from "lucide-react"
import { QuestionDialog } from "@/features/survei/components/question-dialog"
import type { Skala } from "@/features/survei/components/system-field"
import { SISTEM } from "@/features/survei/form-fields"
import type { FormStepDef } from "@/features/survei/form-steps"
import { QUESTION_TYPE_LABEL } from "@/lib/labels"
import { QuestionEditor, type QuestionRow } from "./question-editor"
import { QuestionPreview } from "./question-preview"

const PAGE_SIZE = 8
const QUICK_FILTERS = 4

function typeDisplay(q: QuestionRow, systemKind?: string) {
  if (q.systemKey === "titikPeta") return { label: "Koordinat GPS", accent: true }
  if (q.type === "PHOTO" || systemKind === "Foto") return { label: "Unggah Foto", accent: true }
  if (systemKind === "Pilih dari daftar" || systemKind === "Pilih satu" || q.type === "SINGLE_CHOICE") {
    return { label: "Pilihan Ganda", accent: false }
  }
  if (systemKind === "Daftar produk") return { label: "Daftar Isian", accent: false }
  if (systemKind === "Centang" || systemKind === "Centang beberapa" || systemKind === "Pilih beberapa" || q.type === "MULTI_CHOICE") {
    return { label: "Kotak Centang", accent: false }
  }
  if (systemKind === "Teks singkat" || q.type === "SHORT_TEXT") return { label: "Teks Singkat", accent: false }
  if (systemKind === "Teks panjang" || q.type === "LONG_TEXT") return { label: "Teks Panjang", accent: false }
  return { label: systemKind ?? QUESTION_TYPE_LABEL[q.type], accent: false }
}

function questionSubtitle(q: QuestionRow, categoryMap: Map<string, string>) {
  if (q.hint?.trim()) return q.hint.trim()
  if (!q.systemKey && q.categoryIds.length > 0) {
    const names = q.categoryIds.map((id) => categoryMap.get(id)).filter(Boolean)
    if (names.length) return `Khusus kategori ${names.join(", ")}`
  }
  if (!q.systemKey && q.options.length > 0) {
    return `Pilihan: ${q.options.slice(0, 4).join(", ")}${q.options.length > 4 ? "…" : ""}`
  }
  return null
}

export function QuestionDirectory({
  questions,
  steps,
  categories,
  scales,
}: {
  questions: QuestionRow[]
  steps: FormStepDef[]
  categories: { id: string; name: string }[]
  scales: Skala[]
}) {
  const [sectionId, setSectionId] = useState("")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]))
  const fallback = steps.find((s) => s.key === "SURVEI")?.id
  const known = new Set(steps.map((s) => s.id))

  const ordered = steps.flatMap((step) =>
    questions
      .filter((q) => (q.stepId && known.has(q.stepId) ? q.stepId : fallback) === step.id)
      .map((question) => ({ step, question })),
  )

  const search = query.trim().toLocaleLowerCase("id")
  const filtered = ordered
    .map((row, i) => ({ ...row, position: i + 1 }))
    .filter(
      ({ question, step }) =>
        (!sectionId || sectionId === step.id) &&
        (!search || [question.label, question.hint, step.name].some((s) => s?.toLocaleLowerCase("id").includes(search))),
    )

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const start = (current - 1) * PAGE_SIZE
  const visible = filtered.slice(start, start + PAGE_SIZE)

  const more = steps.slice(QUICK_FILTERS)
  const extraSelected = more.some((s) => s.id === sectionId)

  const activeCount = questions.filter((q) => q.isActive).length
  const requiredCount = questions.filter((q) => q.isActive && q.required).length
  const activeStepIds = new Set(
    ordered.filter(({ question }) => question.isActive).map(({ step }) => step.id),
  )

  function filterSection(id: string) {
    setSectionId(id)
    setPage(1)
  }

  return (
    <div className="qst-page">
      <header className="qst-head">
        <div>
          <h1>Pertanyaan Survei Lapangan</h1>
          <p>Atur daftar pertanyaan, tipe isian, dan aturan wajib pada aplikasi pendataan petugas KKN.</p>
        </div>

        <div className="qst-head-actions">
          <QuestionPreview questions={questions} steps={steps} categories={categories} scales={scales} />
          <QuestionDialog categories={categories} steps={steps} stepId={sectionId || undefined}>
            <button type="button" className="qst-btn-add">
              <Plus size={16} aria-hidden="true" />
              <span>Tambah Pertanyaan</span>
            </button>
          </QuestionDialog>
        </div>
      </header>

      <section className="qst-kpi-grid" aria-label="Ringkasan kuesioner">
        <article className="qst-kpi-card">
          <div className="qst-kpi-copy">
            <span className="qst-kpi-label">Total Pertanyaan</span>
            <strong className="qst-kpi-value">{activeCount.toLocaleString("id-ID")}</strong>
            <span className="qst-kpi-note">
              Tersusun dalam {activeStepIds.size || steps.length} bagian survei
            </span>
          </div>
          <div className="qst-kpi-icon is-blue" aria-hidden="true">
            <BookOpenCheck size={20} />
          </div>
        </article>

        <article className="qst-kpi-card">
          <div className="qst-kpi-copy">
            <span className="qst-kpi-label">Isian Wajib</span>
            <strong className="qst-kpi-value">{requiredCount.toLocaleString("id-ID")}</strong>
            <span className="qst-kpi-note is-success">Validasi otomatis sebelum kirim</span>
          </div>
          <div className="qst-kpi-icon is-green" aria-hidden="true">
            <CircleCheck size={20} />
          </div>
        </article>

      </section>

      <section className="qst-card" aria-label="Daftar pertanyaan survei">
        <div className="qst-toolbar">
          <div className="qst-tabs" role="group" aria-label="Filter bagian">
            <button
              type="button"
              className="qst-tab"
              aria-pressed={!sectionId}
              onClick={() => filterSection("")}
            >
              Semua Bagian <b>{questions.length}</b>
            </button>

            {steps.slice(0, QUICK_FILTERS).map((s) => (
              <button
                type="button"
                key={s.id}
                className="qst-tab"
                aria-pressed={sectionId === s.id}
                onClick={() => filterSection(s.id)}
              >
                {s.name}
              </button>
            ))}

            {more.length > 0 && (
              <label className="qst-more" data-active={extraSelected}>
                <select
                  aria-label="Bagian lainnya"
                  value={extraSelected ? sectionId : ""}
                  onChange={(e) => filterSection(e.target.value)}
                >
                  <option disabled value="">
                    Bagian lainnya
                  </option>
                  {more.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} aria-hidden="true" />
              </label>
            )}
          </div>

          <label className="qst-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              aria-label="Cari pertanyaan"
              placeholder="Cari pertanyaan..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
            />
          </label>
        </div>

        {visible.length === 0 ? (
          <div className="qst-empty">
            <p>{query.trim() ? "Tidak ada pertanyaan yang cocok dengan pencarian." : "Belum ada pertanyaan di bagian ini."}</p>
            {(query || sectionId) && (
              <button
                type="button"
                className="qst-link-btn"
                onClick={() => {
                  setQuery("")
                  filterSection("")
                }}
              >
                Tampilkan semua pertanyaan
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="qst-table-scroll">
              <table className="qst-table" aria-label="Pertanyaan survei">
                <thead>
                  <tr>
                    <th scope="col">Urutan</th>
                    <th scope="col">Pertanyaan</th>
                    <th scope="col">Bagian</th>
                    <th scope="col">Tipe Isian</th>
                    <th scope="col">Aturan</th>
                    <th scope="col">Status</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map(({ question: q, step, position }) => {
                    const system = q.systemKey ? SISTEM.get(q.systemKey) : undefined
                    const typeInfo = typeDisplay(q, system?.jenis)
                    const sub = questionSubtitle(q, categoryMap)
                    return (
                      <tr key={q.id} className={!q.isActive ? "is-inactive-row" : undefined}>
                        <td className="qst-order">#{String(position).padStart(2, "0")}</td>
                        <td className="qst-title-cell">
                          <span className="qst-title">{q.label}</span>
                          {sub && <small className="qst-hint">{sub}</small>}
                        </td>
                        <td className="qst-section-cell">{step.name}</td>
                        <td>
                          <span className={`qst-pill ${typeInfo.accent ? "is-blue" : "is-neutral"}`}>
                            {typeInfo.label}
                          </span>
                        </td>
                        <td>
                          <span className={`qst-pill ${q.required ? "is-required" : "is-neutral"}`}>
                            {q.required ? "Wajib" : "Opsional"}
                          </span>
                        </td>
                        <td>
                          <span className={`qst-status ${q.isActive ? "is-active" : "is-inactive"}`}>
                            {q.isActive ? "Aktif" : "Nonaktif"}
                          </span>
                        </td>
                        <td>
                          <QuestionEditor question={q} stepId={step.id} categories={categories} steps={steps}>
                            <button type="button" className="qst-edit-btn" aria-label={`Ubah ${q.label}`}>
                              <Pencil size={14} aria-hidden="true" />
                              Ubah
                            </button>
                          </QuestionEditor>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="qst-mobile-list">
              {visible.map(({ question: q, step, position }) => {
                const system = q.systemKey ? SISTEM.get(q.systemKey) : undefined
                const typeInfo = typeDisplay(q, system?.jenis)
                const sub = questionSubtitle(q, categoryMap)
                return (
                  <div key={q.id} className="qst-mitem">
                    <div className="qst-mhead">
                      <span className="qst-order">#{String(position).padStart(2, "0")} · {step.name}</span>
                      <span className={`qst-status ${q.isActive ? "is-active" : "is-inactive"}`}>
                        {q.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                    <div>
                      <span className="qst-title">{q.label}</span>
                      {sub && <small className="qst-hint">{sub}</small>}
                    </div>
                    <div className="qst-mfoot">
                      <div className="qst-mmeta">
                        <span className={`qst-pill ${typeInfo.accent ? "is-blue" : "is-neutral"}`}>
                          {typeInfo.label}
                        </span>
                        <span className={`qst-pill ${q.required ? "is-required" : "is-neutral"}`}>
                          {q.required ? "Wajib" : "Opsional"}
                        </span>
                      </div>
                      <QuestionEditor question={q} stepId={step.id} categories={categories} steps={steps}>
                        <button type="button" className="qst-edit-btn" aria-label={`Ubah ${q.label}`}>
                          <Pencil size={14} aria-hidden="true" />
                          Ubah
                        </button>
                      </QuestionEditor>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}

        <footer className="qst-foot">
          <div className="qst-foot-left">
            <span role="status">
              {filtered.length
                ? `Menampilkan ${start + 1}–${start + visible.length} pertanyaan (dari total ${activeCount} pertanyaan aktif)`
                : "0 pertanyaan ditampilkan"}
            </span>
            {pages > 1 && (
              <nav className="qst-pager" aria-label="Halaman pertanyaan">
                <button
                  type="button"
                  disabled={current === 1}
                  aria-label="Halaman sebelumnya"
                  onClick={() => setPage(current - 1)}
                >
                  <ChevronLeft size={15} />
                </button>
                <span className="qst-pager-idx">
                  {current} / {pages}
                </span>
                <button
                  type="button"
                  disabled={current === pages}
                  aria-label="Halaman berikutnya"
                  onClick={() => setPage(current + 1)}
                >
                  <ChevronRight size={15} />
                </button>
              </nav>
            )}
          </div>

          <div className="qst-foot-right">
            <span>Perubahan otomatis tersinkron ke survei lapangan</span>
            <span className="qst-dot-sep" aria-hidden="true">·</span>
            <Link href="/admin/pertanyaan?kelola=1" className="qst-link-btn">
              Kelola urutan &amp; bagian
            </Link>
          </div>
        </footer>
      </section>
    </div>
  )
}
