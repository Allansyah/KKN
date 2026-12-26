"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowDown, ArrowUp, ExternalLink, Loader2, Plus, RotateCcw, Save, Trash2,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { saveFaqAction } from "@/features/faq/faq.actions"
import { DEFAULT_FAQ, FAQ_TOPICS, faqSettingsSchema, type FaqItem, type FaqSettings } from "@/features/faq/faq.schema"
import { uuid } from "@/lib/format"

export function FaqManager({ initial }: { initial: FaqSettings }) {
  const router = useRouter()
  const [data, setData] = useState<FaqSettings>(initial)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)

  function updateField<K extends keyof FaqSettings>(key: K, val: FaqSettings[K]) {
    setData((prev) => ({ ...prev, [key]: val }))
    setDirty(true)
  }

  function updateItem(index: number, patch: Partial<FaqItem>) {
    setData((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }))
    setDirty(true)
  }

  function addItem() {
    setData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `faq-${uuid().slice(0, 8)}`,
          category: "Cara Memesan",
          question: "",
          answer: "",
          isPublished: true,
          isExpanded: false,
        },
      ],
    }))
    setDirty(true)
  }

  function removeItem(index: number) {
    setData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }))
    setDirty(true)
  }

  function moveItem(index: number, delta: -1 | 1) {
    const target = index + delta
    if (target < 0 || target >= data.items.length) return
    setData((prev) => {
      const next = [...prev.items]
      const [moved] = next.splice(index, 1)
      next.splice(target, 0, moved)
      return { ...prev, items: next }
    })
    setDirty(true)
  }

  function resetDefault() {
    if (!confirm("Kembalikan daftar FAQ ke isi bawaan? Perubahan yang belum disimpan akan diganti.")) return
    setData(DEFAULT_FAQ)
    setDirty(true)
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const parsed = faqSettingsSchema.safeParse(data)
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Periksa kembali isian FAQ.")
      return
    }
    setSaving(true)
    const res = await saveFaqAction(parsed.data).catch(() => ({ ok: false as const, error: "Gagal menyimpan FAQ." }))
    setSaving(false)
    if (!res.ok) {
      toast.error(res.error)
      return
    }
    setData(parsed.data)
    setDirty(false)
    toast.success("FAQ berhasil disimpan dan diperbarui di website.")
    router.refresh()
  }

  const publishedCount = data.items.filter((i) => i.isPublished).length

  return (
    <form onSubmit={save} className="mx-auto grid max-w-5xl gap-5" noValidate>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">FAQ Cara Memesan</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola pertanyaan dan jawaban seputar cara memesan yang tampil pada halaman publik FAQ.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild type="button" variant="outline">
            <Link href="/faq" target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-4" aria-hidden="true" />
              Lihat Halaman FAQ
            </Link>
          </Button>
          <Button type="button" variant="outline" onClick={resetDefault} disabled={saving}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Reset Bawaan
          </Button>
          <Button type="submit" disabled={saving || !dirty}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Simpan Perubahan
          </Button>
        </div>
      </div>

      <section className="grid gap-4 rounded-2xl border bg-card p-5 shadow-2xs">
        <div>
          <h2 className="text-base font-semibold text-foreground">Judul &amp; Pengantar Halaman</h2>
          <p className="text-xs text-muted-foreground">Tampil di bagian atas halaman /faq.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-semibold">
            Judul Halaman FAQ
            <Input
              value={data.title}
              onChange={(e) => updateField("title", e.target.value)}
              placeholder="Pertanyaan Seputar Cara Memesan"
              maxLength={120}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold">
            Deskripsi Singkat
            <Input
              value={data.subtitle}
              onChange={(e) => updateField("subtitle", e.target.value)}
              placeholder="Panduan lengkap memesan produk dan jasa UMKM..."
              maxLength={300}
            />
          </label>
        </div>
      </section>

      <section className="grid gap-4 rounded-2xl border bg-card p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Daftar Pertanyaan ({publishedCount} tampil dari {data.items.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Atur urutan, topik, jawaban, serta status tampil setiap pertanyaan FAQ.
            </p>
          </div>
          <Button type="button" variant="outline" onClick={addItem} disabled={data.items.length >= 50}>
            <Plus className="size-4" aria-hidden="true" />
            Tambah Pertanyaan
          </Button>
        </div>

        <datalist id="faq-topics-list">
          {FAQ_TOPICS.map((topic) => (
            <option key={topic} value={topic} />
          ))}
        </datalist>

        {data.items.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            Belum ada pertanyaan FAQ. Klik &ldquo;Tambah Pertanyaan&rdquo; untuk membuat pertanyaan baru.
          </div>
        ) : (
          <div className="grid gap-4">
            {data.items.map((item, idx) => (
              <article key={item.id} className="grid gap-3 rounded-xl border bg-background/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                      #{idx + 1}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.isPublished ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {item.isPublished ? "Tampil di publik" : "Disembunyikan"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Naikkan pertanyaan ${idx + 1}`}
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                    >
                      <ArrowUp className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Turunkan pertanyaan ${idx + 1}`}
                      disabled={idx === data.items.length - 1}
                      onClick={() => moveItem(idx, 1)}
                    >
                      <ArrowDown className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Hapus pertanyaan ${idx + 1}`}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => removeItem(idx)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
                  <label className="grid gap-1.5 text-sm font-semibold">
                    Pertanyaan
                    <Input
                      value={item.question}
                      onChange={(e) => updateItem(idx, { question: e.target.value })}
                      placeholder="Contoh: Bagaimana cara memesan produk?"
                      maxLength={240}
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm font-semibold">
                    Topik
                    <Input
                      list="faq-topics-list"
                      value={item.category}
                      onChange={(e) => updateItem(idx, { category: e.target.value })}
                      placeholder="Cara Memesan"
                      maxLength={60}
                    />
                  </label>
                </div>

                <label className="grid gap-1.5 text-sm font-semibold">
                  Jawaban
                  <Textarea
                    rows={3}
                    value={item.answer}
                    onChange={(e) => updateItem(idx, { answer: e.target.value })}
                    placeholder="Tuliskan penjelasan langkah pemesanan dengan jelas..."
                    maxLength={2000}
                  />
                </label>

                <div className="flex flex-wrap gap-5 pt-1 text-sm">
                  <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={item.isPublished}
                      onChange={(e) => updateItem(idx, { isPublished: e.target.checked })}
                      className="size-4 accent-primary"
                    />
                    Tampilkan di halaman publik
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={item.isExpanded}
                      onChange={(e) => updateItem(idx, { isExpanded: e.target.checked })}
                      className="size-4 accent-primary"
                    />
                    Terbuka otomatis saat halaman dibuka
                  </label>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </form>
  )
}
