"use client"

import { AdminFilters } from "@/components/admin/admin-filters"
import { useRef, useState, useTransition } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ExternalLink, Loader2, Save, Upload } from "lucide-react"
import { toast } from "sonner"
import { useSave } from "@/components/admin/modal"
import { refreshMapCache, revokeAllSessions, saveSettings } from "@/features/pengaturan/pengaturan.actions"
import type { Settings } from "@/features/pengaturan/pengaturan.schema"
import { compress } from "@/features/survei/components/image-upload"
import "./pengaturan.css"

async function unggahFoto(file: File): Promise<{ key: string; url: string }> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Foto harus JPG, PNG, atau WebP.")
  const kecil = await compress(file).catch(() => { throw new Error("File rusak atau bukan gambar.") })
  if (kecil.size > 2 * 1024 * 1024) throw new Error("Ukuran gambar setelah kompresi melebihi 2 MB.")
  const form = new FormData()
  form.set("file", new File([kecil], "sampul.jpg", { type: "image/jpeg" }))
  const res = await fetch("/api/admin/foto", { method: "POST", body: form }).catch(() => { throw new Error("Koneksi terputus. Coba lagi.") })
  const isi = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(isi.error ?? "Foto gagal diunggah.")
  return { key: isi.key as string, url: isi.url as string }
}

function ToggleRow({
  id,
  title,
  description,
  checked,
  onChange,
}: {
  id: string
  title: string
  description: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="stg-toggle-row">
      <div className="stg-toggle-copy">
        <span id={`${id}-label`} className="stg-toggle-title">
          {title}
        </span>
        <span id={`${id}-desc`} className="stg-toggle-desc">
          {description}
        </span>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-desc`}
        className="stg-switch"
        onClick={() => onChange(!checked)}
      />
    </div>
  )
}

export function SettingsForm({
  value,
  initialHeroPhotoUrl = null,
  initialAboutPhotoUrl = null,
}: {
  value: Settings
  initialHeroPhotoUrl?: string | null
  initialAboutPhotoUrl?: string | null
}) {
  const router = useRouter()
  const [section, setSection] = useState("")
  const [d, setD] = useState(value)
  const [heroPhotoUrl, setHeroPhotoUrl] = useState<string | null>(initialHeroPhotoUrl)
  const [aboutPhotoUrl, setAboutPhotoUrl] = useState<string | null>(initialAboutPhotoUrl)
  const [uploadingSlot, setUploadingSlot] = useState<"hero" | "about" | null>(null)
  const [confirmRevoke, setConfirmRevoke] = useState(false)
  const [refreshingCache, startCacheTransition] = useTransition()
  const [revokingSessions, startRevokeTransition] = useTransition()
  const heroInputRef = useRef<HTMLInputElement>(null)
  const aboutInputRef = useRef<HTMLInputElement>(null)
  const { sibuk, jalan } = useSave()

  async function pilihFoto(slot: "hero" | "about", e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    setUploadingSlot(slot)
    try {
      const hasil = await unggahFoto(file)
      const cleanName = file.name.slice(0, 120)
      if (slot === "hero") {
        setD((lama) => ({ ...lama, heroPhotoKey: hasil.key, heroPhotoName: cleanName }))
        setHeroPhotoUrl(hasil.url)
      } else {
        setD((lama) => ({ ...lama, aboutPhotoKey: hasil.key, aboutPhotoName: cleanName }))
        setAboutPhotoUrl(hasil.url)
      }
      toast.success("Gambar terunggah. Klik Simpan Perubahan untuk menerapkannya.")
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setUploadingSlot(null)
    }
  }

  function handleRefreshCache() {
    startCacheTransition(async () => {
      const res = await refreshMapCache()
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      toast.success("Cache peta dan direktori publik berhasil disegarkan.")
      router.refresh()
    })
  }

  function handleRevokeAll() {
    startRevokeTransition(async () => {
      const res = await revokeAllSessions()
      setConfirmRevoke(false)
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      toast.success("Seluruh sesi aktif pengguna lain telah dikunci ulang.")
      router.refresh()
    })
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    jalan(
      () =>
        saveSettings({
          ...d,
          umkmTarget: Number(d.umkmTarget) || 0,
          maxLoginFailures: Number(d.maxLoginFailures) || 5,
          loginLockMinutes: Number(d.loginLockMinutes) || 15,
        }),
      "Pengaturan sistem berhasil disimpan.",
    )
  }

  const busyUpload = uploadingSlot !== null

  return (
    <>
      <form className="stg-page" onSubmit={handleSubmit} onInvalidCapture={event => {
        const input = event.target as HTMLInputElement
        if (section && !input.offsetWidth) {
          setSection("")
          requestAnimationFrame(() => input.focus())
        }
      }}>
        <header className="stg-head">
          <div>
            <h1>Pengaturan Sistem</h1>
            <p>
              Kelola identitas program {d.activePeriod || "KKN Tematik 2026"}, kebijakan keamanan sesi, dan preferensi publikasi katalog UMKM.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <AdminFilters fields={[{ name: "section", label: "Bagian pengaturan", value: section, all: "Semua bagian", options: [
              { value: "identity", label: "Identitas dan wilayah" }, { value: "frontpage", label: "Konten halaman depan" },
              { value: "security", label: "Keamanan dan sesi" }, { value: "catalog", label: "Publikasi katalog" },
              { value: "danger", label: "Pemeliharaan sesi" }] }]} onApply={values => setSection(values.section)}/>
          <button type="submit" className="stg-btn-save" disabled={sibuk || busyUpload}>
            {sibuk ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
            <span>{sibuk ? "Menyimpan..." : "Simpan Perubahan"}</span>
          </button>
          </div>
        </header>

        {/* 1. Identitas & Wilayah Program */}
        <section className="stg-card" style={section && section !== "identity" ? { display: "none" } : undefined} aria-labelledby="stg-sec-identity">
          <div className="stg-card-head">
            <h2 id="stg-sec-identity">Identitas &amp; Wilayah Program</h2>
            <p>Informasi resmi yang tampil di portal publik dan laporan kelurahan.</p>
          </div>

          <div className="stg-grid-2">
            <div className="stg-field">
              <label htmlFor="s-portalName" className="stg-label">
                Nama Portal
              </label>
              <input
                id="s-portalName"
                type="text"
                required
                maxLength={160}
                className="stg-input"
                value={d.portalName}
                onChange={(e) => setD({ ...d, portalName: e.target.value })}
              />
            </div>

            <div className="stg-field">
              <label htmlFor="s-adminArea" className="stg-label">
                Wilayah Administrasi
              </label>
              <input
                id="s-adminArea"
                type="text"
                required
                maxLength={160}
                className="stg-input"
                value={d.adminArea}
                onChange={(e) => setD({ ...d, adminArea: e.target.value })}
              />
            </div>

            <div className="stg-field">
              <label htmlFor="s-activePeriod" className="stg-label">
                Periode Aktif
              </label>
              <input
                id="s-activePeriod"
                type="text"
                required
                maxLength={80}
                className="stg-input"
                value={d.activePeriod}
                onChange={(e) => setD({ ...d, activePeriod: e.target.value })}
              />
            </div>

            <div className="stg-field">
              <label htmlFor="s-umkmTarget" className="stg-label">
                Target Pendataan UMKM
              </label>
              <input
                id="s-umkmTarget"
                type="number"
                min={0}
                max={100000}
                className="stg-input"
                value={d.umkmTarget}
                onChange={(e) => setD({ ...d, umkmTarget: Number(e.target.value) })}
              />
            </div>
          </div>
        </section>

        {/* 2. Konten & Gambar Halaman Depan */}
        <section className="stg-card" style={section && section !== "frontpage" ? { display: "none" } : undefined} aria-labelledby="stg-sec-frontpage">
          <div className="stg-card-head-row">
            <div className="stg-card-head">
              <h2 id="stg-sec-frontpage">Konten &amp; Gambar Halaman Depan</h2>
              <p>Atur teks sambutan, deskripsi singkat, dan gambar sampul yang tampil di halaman utama publik.</p>
            </div>

            <Link href="/" target="_blank" rel="noopener noreferrer" className="stg-btn-link-outline">
              <ExternalLink size={14} aria-hidden="true" />
              <span>Lihat Halaman Depan</span>
            </Link>
          </div>

          <div className="stg-grid-2">
            <div className="stg-field is-full">
              <label htmlFor="s-heroTitle" className="stg-label">
                Judul Utama Halaman Depan
              </label>
              <input
                id="s-heroTitle"
                type="text"
                required
                maxLength={120}
                className="stg-input"
                value={d.heroTitle}
                onChange={(e) => setD({ ...d, heroTitle: e.target.value })}
              />
            </div>

            <div className="stg-field is-full">
              <label htmlFor="s-heroText" className="stg-label">
                Teks Deskripsi Halaman Depan
              </label>
              <textarea
                id="s-heroText"
                rows={2}
                maxLength={400}
                className="stg-textarea"
                value={d.heroText}
                onChange={(e) => setD({ ...d, heroText: e.target.value })}
              />
            </div>

            <div className="stg-field">
              <label htmlFor="s-heroCtaText" className="stg-label">
                Teks Tombol Utama
              </label>
              <input
                id="s-heroCtaText"
                type="text"
                maxLength={80}
                className="stg-input"
                value={d.heroCtaText}
                onChange={(e) => setD({ ...d, heroCtaText: e.target.value })}
              />
            </div>

            <div className="stg-field">
              <label htmlFor="s-heroBadgeText" className="stg-label">
                Teks Label Pengumuman
              </label>
              <input
                id="s-heroBadgeText"
                type="text"
                maxLength={120}
                className="stg-input"
                value={d.heroBadgeText}
                onChange={(e) => setD({ ...d, heroBadgeText: e.target.value })}
              />
            </div>

            <div className="stg-field">
              <span className="stg-label">Gambar Sampul Utama</span>
              <div className="stg-media-card">
                <div className="stg-media-left">
                  <div className="stg-media-thumb">
                    <Image
                      src={heroPhotoUrl ?? "/beranda/kuliner.webp"}
                      alt="Pratinjau gambar sampul utama"
                      fill
                      sizes="72px"
                    />
                    {uploadingSlot === "hero" && (
                      <div className="stg-media-loading">
                        <Loader2 size={16} className="animate-spin text-[#296199]" aria-label="Mengunggah" />
                      </div>
                    )}
                  </div>
                  <div className="stg-media-meta">
                    <span className="stg-media-name">
                      {d.heroPhotoName || (heroPhotoUrl ? "sampul_utama.jpg" : "kuliner.webp")}
                    </span>
                    <span className="stg-media-spec">1280 x 720 · Maks. 2 MB</span>
                  </div>
                </div>

                <div className="stg-media-actions">
                  <button
                    type="button"
                    className="stg-btn-upload"
                    disabled={busyUpload || sibuk}
                    onClick={() => heroInputRef.current?.click()}
                  >
                    <Upload size={13} aria-hidden="true" />
                    <span>Ganti</span>
                  </button>
                  <input
                    ref={heroInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    aria-label="Pilih gambar sampul utama"
                    onChange={(e) => pilihFoto("hero", e)}
                  />
                </div>
              </div>
            </div>

            <div className="stg-field">
              <span className="stg-label">Gambar Banner Tambahan</span>
              <div className="stg-media-card">
                <div className="stg-media-left">
                  <div className="stg-media-thumb">
                    <Image
                      src={aboutPhotoUrl ?? "/beranda/minuman.webp"}
                      alt="Pratinjau gambar banner tambahan"
                      fill
                      sizes="72px"
                    />
                    {uploadingSlot === "about" && (
                      <div className="stg-media-loading">
                        <Loader2 size={16} className="animate-spin text-[#296199]" aria-label="Mengunggah" />
                      </div>
                    )}
                  </div>
                  <div className="stg-media-meta">
                    <span className="stg-media-name">
                      {d.aboutPhotoName || (aboutPhotoUrl ? "banner_tambahan.jpg" : "minuman.webp")}
                    </span>
                    <span className="stg-media-spec">JPG, PNG · Maks. 2 MB</span>
                  </div>
                </div>

                <div className="stg-media-actions">
                  <button
                    type="button"
                    className="stg-btn-upload"
                    disabled={busyUpload || sibuk}
                    onClick={() => aboutInputRef.current?.click()}
                  >
                    <Upload size={13} aria-hidden="true" />
                    <span>Ganti</span>
                  </button>
                  <input
                    ref={aboutInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    aria-label="Pilih gambar banner tambahan"
                    onChange={(e) => pilihFoto("about", e)}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Keamanan & Kontrol Sesi */}
        <section className="stg-card" style={section && section !== "security" ? { display: "none" } : undefined} aria-labelledby="stg-sec-security">
          <div className="stg-card-head">
            <h2 id="stg-sec-security">Keamanan &amp; Kontrol Sesi</h2>
            <p>Atur pembatasan percobaan masuk dan aturan pembuatan akun.</p>
          </div>

          <div className="stg-grid-2">
            <div className="stg-field">
              <label htmlFor="s-maxLoginFailures" className="stg-label">
                Batas Gagal Masuk
              </label>
              <select
                id="s-maxLoginFailures"
                className="stg-select"
                value={d.maxLoginFailures}
                onChange={(e) => setD({ ...d, maxLoginFailures: Number(e.target.value) })}
              >
                <option value={3}>3 kali gagal berturut-turut</option>
                <option value={5}>5 kali gagal berturut-turut</option>
                <option value={8}>8 kali gagal berturut-turut</option>
                <option value={10}>10 kali gagal berturut-turut</option>
              </select>
            </div>

            <div className="stg-field">
              <label htmlFor="s-loginLockMinutes" className="stg-label">
                Durasi Penguncian Sesi
              </label>
              <select
                id="s-loginLockMinutes"
                className="stg-select"
                value={d.loginLockMinutes}
                onChange={(e) => setD({ ...d, loginLockMinutes: Number(e.target.value) })}
              >
                <option value={5}>5 menit</option>
                <option value={15}>15 menit</option>
                <option value={30}>30 menit</option>
                <option value={60}>60 menit</option>
              </select>
            </div>
          </div>

          <div className="stg-toggle-list has-top-border">
            <ToggleRow
              id="s-autoLock"
              title="Kunci sesi otomatis saat batas gagal tercapai"
              description={`Menampilkan hitung mundur ${d.loginLockMinutes} menit pada halaman masuk.`}
              checked={d.autoLockSession}
              onChange={(autoLockSession) => setD({ ...d, autoLockSession })}
            />
            <ToggleRow
              id="s-disableSignup"
              title="Nonaktifkan pendaftaran akun publik"
              description="Akun petugas KKN dan kelurahan hanya dapat dibuat oleh Super Admin."
              checked={d.disablePublicSignup}
              onChange={(disablePublicSignup) => setD({ ...d, disablePublicSignup })}
            />
            <ToggleRow
              id="s-requireVerify"
              title="Wajibkan verifikasi kelurahan sebelum tayang"
              description="Data survei baru berstatus Menunggu hingga disetujui verifikator."
              checked={d.requireVerification}
              onChange={(requireVerification) => setD({ ...d, requireVerification })}
            />
          </div>
        </section>

        {/* 4. Publikasi Katalog & Aplikasi Lapangan */}
        <section className="stg-card" style={section && section !== "catalog" ? { display: "none" } : undefined} aria-labelledby="stg-sec-catalog">
          <div className="stg-card-head">
            <h2 id="stg-sec-catalog">Publikasi Katalog &amp; Aplikasi Lapangan</h2>
            <p>Pengaturan tampilan direktori publik serta sinkronisasi perangkat survei.</p>
          </div>

          <div className="stg-toggle-list">
            <ToggleRow
              id="s-showMap"
              title="Tampilkan peta sebaran di katalog publik"
              description="Pengunjung dapat melihat titik lokasi UMKM per RW pada peta interaktif."
              checked={d.showPublicMap}
              onChange={(showPublicMap) => setD({ ...d, showPublicMap })}
            />
            <ToggleRow
              id="s-offlineDraft"
              title="Mode simpan offline untuk petugas KKN"
              description="Mengizinkan penyimpanan draf survei di perangkat saat sinyal lemah."
              checked={d.offlineDraftMode}
              onChange={(offlineDraftMode) => setD({ ...d, offlineDraftMode })}
            />
          </div>
        </section>

        {/* 5. Tindakan Pemeliharaan Sesi */}
        <section className="stg-danger-card" style={section && section !== "danger" ? { display: "none" } : undefined} aria-labelledby="stg-sec-danger">
          <div className="stg-danger-copy">
            <h2 id="stg-sec-danger">Tindakan Pemeliharaan Sesi</h2>
            <p>Gunakan hanya saat pemeliharaan sistem atau pergantian periode KKN.</p>
          </div>

          <div className="stg-danger-actions">
            <button
              type="button"
              className="stg-btn-outline"
              disabled={refreshingCache || revokingSessions}
              onClick={handleRefreshCache}
            >
              {refreshingCache ? "Menyegarkan..." : "Segarkan Cache Peta"}
            </button>
            <button
              type="button"
              className="stg-btn-danger-soft"
              disabled={revokingSessions || refreshingCache}
              onClick={() => setConfirmRevoke(true)}
            >
              {revokingSessions ? "Mengunci Sesi..." : "Kunci Semua Sesi Aktif"}
            </button>
          </div>
        </section>
      </form>

      {confirmRevoke && (
        <div
          className="stg-confirm-backdrop"
          data-lenis-prevent=""
          role="dialog"
          aria-modal="true"
          aria-labelledby="stg-confirm-title"
          onClick={() => !revokingSessions && setConfirmRevoke(false)}
        >
          <div className="stg-confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <h3 id="stg-confirm-title">Kunci Semua Sesi Aktif?</h3>
            <p>
              Seluruh akun petugas KKN dan pengelola lain yang sedang masuk akan langsung dikeluarkan dari sesi aktif dan harus masuk kembali. Sesi Super Admin Anda tetap aktif.
            </p>
            <div className="stg-confirm-actions">
              <button
                type="button"
                className="stg-btn-outline"
                disabled={revokingSessions}
                onClick={() => setConfirmRevoke(false)}
              >
                Batal
              </button>
              <button
                type="button"
                className="stg-btn-danger-soft"
                disabled={revokingSessions}
                onClick={handleRevokeAll}
              >
                {revokingSessions ? "Mengunci..." : "Ya, Kunci Semua Sesi"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
