"use client"

import { useWatch } from "react-hook-form"
import { AlertTriangle, CheckCircle2, Eye, Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { rupiah, wilayah } from "@/lib/format"
import { BUSINESS_STATUS_LABEL, LEGAL_LABEL, ONLINE_READY_LABEL, PLATFORM_LABEL, keys } from "@/lib/labels"
import { berlaku, completeness, submitIssues, terjawab, type SurveyQ, type UmkmForm } from "@/lib/validation/umkm"

/** Pratinjau: memperlihatkan bagian mana yang akan dilihat publik dan mana yang hanya internal. */
export function ReviewStep({ categories, scales, questions, goTo }: {
  categories: { id: string; name: string }[]; scales: { id: string; name: string }[]; questions: SurveyQ[]; goTo: (step: string) => void
}) {
  const d = useWatch<UmkmForm>() as UmkmForm
  const issues = submitIssues(d, questions)
  const tambahan = questions.filter((q) => !q.systemKey && q.isActive !== false && berlaku(q, d.categoryId))
  const c = d.consents
  const baris: [string, string, boolean][] = [
    ["Nama usaha", d.businessName, c.PROFILE],
    ["Kategori", [categories.find((k) => k.id === d.categoryId)?.name, d.subcategory].filter(Boolean).join(", "), c.PROFILE],
    ["Deskripsi", d.description, c.PROFILE],
    ["Status usaha", BUSINESS_STATUS_LABEL[d.businessStatus], c.PROFILE],
    ["Nama pemilik", d.ownerName, c.PROFILE && c.OWNER_NAME],
    ["Kontak pemilik", d.privatePhone, false],
    ["WhatsApp bisnis", d.whatsapp, c.PROFILE && c.WHATSAPP],
    ["Alamat dan titik peta", [d.address, d.latitude !== null ? `${d.latitude}, ${d.longitude}` : ""].filter(Boolean).join(" | "), c.PROFILE && c.LOCATION],
    ["Wilayah", wilayah(d.rw, d.rt), c.PROFILE],
    ["Status NIB", LEGAL_LABEL[d.nibStatus], false],
    ["Produk", d.products.map((p) => `${p.name || "(tanpa nama)"}${p.price ? ` (${rupiah(p.price)})` : ""}`).join(", "), c.PROFILE],
    ["Media sosial", keys(PLATFORM_LABEL).filter((p) => d.social[p]).map((p) => PLATFORM_LABEL[p]).join(", "), c.PROFILE && c.SOCIAL_LINKS],
    ["Foto usaha", `${d.images.length} foto`, c.PROFILE && c.BUSINESS_PHOTO],
    ["Foto produk", `${d.products.reduce((n, p) => n + p.images.length, 0)} foto`, c.PROFILE && c.PRODUCT_PHOTO],
    ["Skala usaha", scales.find((k) => k.id === d.scaleId)?.name ?? "", false],
    ["Bisa dipasarkan online", d.onlineReady ? ONLINE_READY_LABEL[d.onlineReady] : "", false],
    ["Kendala dan harapan", [d.challenges, d.hopes].filter(Boolean).join(" | "), false],
    ...(tambahan.length ? [["Pertanyaan tambahan", `${tambahan.filter((q) => terjawab(d.answers?.[q.id])).length} dari ${tambahan.length} dijawab`, false] as [string, string, boolean]] : []),
  ]
  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="flex justify-between text-sm"><span>Kelengkapan data</span><strong className="tabular-nums">{completeness(d)}%</strong></div>
        <progress className="mt-1 h-2 w-full accent-biru" value={completeness(d)} max={100} aria-label="Kelengkapan data" />
      </div>
      {issues.length ? (
        <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-950">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" />Lengkapi dulu sebelum dikirim</p>
          <ul className="mt-2 flex flex-col">
            {issues.map((i) => (
              <li key={i.message}><Button type="button" variant="link" className="h-auto min-h-10 px-0 text-left whitespace-normal text-amber-950 underline" onClick={() => goTo(i.step)}>{i.message}</Button></li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="flex items-center gap-2 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900"><CheckCircle2 className="size-4" />Syarat minimum terpenuhi. Data siap dikirim untuk verifikasi.</p>
      )}
      <dl className="divide-y rounded-lg border bg-card">
        {baris.map(([label, isi, publik]) => (
          <div key={label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 p-3 text-base sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:text-sm sm:gap-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="min-w-0 break-words whitespace-pre-line max-sm:order-1 max-sm:col-span-2">{isi || "Belum diisi"}</dd>
            <dd className="flex items-center gap-1 text-xs text-muted-foreground">{publik ? <><Eye className="size-3.5" />Publik</> : <><Lock className="size-3.5" />Internal</>}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
