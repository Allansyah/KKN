"use client"

import { useEffect, useState } from "react"
import { Check, Clock3, Copy, Download, MapPin, Share2, Store, X } from "lucide-react"
import { toast } from "sonner"

type ShareCardProps = {
  businessName: string
  slug: string
  url: string
  qr: string
  subtitle: string
  statusLabel: string
  isOpen: boolean
  hours: string | null
  address: string | null
  bannerUrl: string | null
  photoUrl: string | null
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const ir = img.naturalWidth / (img.naturalHeight || 1)
  const cr = w / h
  let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight
  if (ir > cr) { sw = sh * cr; sx = (img.naturalWidth - sw) / 2 }
  else { sh = sw / cr; sy = (img.naturalHeight - sh) / 2 }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text
  let out = text
  while (out.length > 1 && ctx.measureText(out + "…").width > maxW) out = out.slice(0, -1)
  return out.trimEnd() + "…"
}

async function renderShareCardBlob(p: ShareCardProps): Promise<Blob> {
  const W = 760, H = 820, R = 28
  const c = document.createElement("canvas")
  c.width = W
  c.height = H
  const ctx = c.getContext("2d")!

  ctx.save()
  roundRect(ctx, 0, 0, W, H, R)
  ctx.clip()

  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, W, H)

  // Banner atas
  const bannerH = 260
  ctx.fillStyle = "#002555"
  ctx.fillRect(0, 0, W, bannerH)
  const coverSrc = p.bannerUrl ?? p.photoUrl
  if (coverSrc) {
    const img = await loadImg(coverSrc).catch(() => null)
    if (img) drawCover(ctx, img, 0, 0, W, bannerH)
  }
  const grad = ctx.createLinearGradient(0, 0, 0, bannerH)
  grad.addColorStop(0, "rgba(0,0,0,0.28)")
  grad.addColorStop(0.5, "rgba(0,0,0,0.38)")
  grad.addColorStop(1, "rgba(0,0,0,0.78)")
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, bannerH)

  // Lencana kiri atas
  ctx.font = "600 22px system-ui, -apple-system, sans-serif"
  const tag = "UMKM Medokan Semampir"
  const tagW = ctx.measureText(tag).width + 36
  ctx.fillStyle = "rgba(0,0,0,0.52)"
  roundRect(ctx, 28, 26, tagW, 42, 21)
  ctx.fill()
  ctx.fillStyle = "#ffffff"
  ctx.fillText(tag, 46, 54)

  // Status kanan atas
  if (p.statusLabel) {
    ctx.font = "600 22px system-ui, -apple-system, sans-serif"
    const stW = ctx.measureText(p.statusLabel).width + 28
    ctx.fillStyle = p.isOpen ? "#dcfce7" : "#eeedf2"
    roundRect(ctx, W - 28 - stW, 26, stW, 42, 10)
    ctx.fill()
    ctx.fillStyle = p.isOpen ? "#14532d" : "#43474f"
    ctx.fillText(p.statusLabel, W - 14 - stW, 54)
  }

  // Avatar menumpuk di bawah banner
  const avX = 32, avY = bannerH - 56, avS = 112
  ctx.save()
  roundRect(ctx, avX - 4, avY - 4, avS + 8, avS + 8, 24)
  ctx.fillStyle = "#ffffff"
  ctx.fill()
  roundRect(ctx, avX, avY, avS, avS, 20)
  ctx.clip()
  ctx.fillStyle = "#eeedf2"
  ctx.fillRect(avX, avY, avS, avS)
  if (p.photoUrl) {
    const av = await loadImg(p.photoUrl).catch(() => null)
    if (av) drawCover(ctx, av, avX, avY, avS, avS)
  }
  ctx.restore()

  // Nama usaha & subjudul
  const titleX = avX + avS + 24
  const maxTitleW = W - titleX - 32
  ctx.fillStyle = "#002555"
  ctx.font = "700 34px system-ui, -apple-system, sans-serif"
  ctx.fillText(ellipsize(ctx, p.businessName, maxTitleW), titleX, bannerH + 34)
  if (p.subtitle) {
    ctx.fillStyle = "#43474f"
    ctx.font = "400 24px system-ui, -apple-system, sans-serif"
    ctx.fillText(ellipsize(ctx, p.subtitle, maxTitleW), titleX, bannerH + 68)
  }

  // Info jam & alamat
  let infoY = bannerH + 132
  ctx.font = "400 24px system-ui, -apple-system, sans-serif"
  if (p.hours) {
    ctx.fillStyle = "#296199"
    ctx.fillText("Jam:", 32, infoY)
    ctx.fillStyle = "#43474f"
    ctx.fillText(ellipsize(ctx, p.hours, W - 120), 96, infoY)
    infoY += 44
  }
  if (p.address) {
    ctx.fillStyle = "#296199"
    ctx.fillText("Lokasi:", 32, infoY)
    ctx.fillStyle = "#43474f"
    ctx.fillText(ellipsize(ctx, p.address, W - 144), 120, infoY)
  }

  // Bagian bawah QR
  const footH = 200
  const footY = H - footH
  ctx.fillStyle = "#f4f3f8"
  ctx.fillRect(0, footY, W, footH)
  ctx.strokeStyle = "#c4c6d1"
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, footY)
  ctx.lineTo(W, footY)
  ctx.stroke()

  const qrBox = 144
  const qrX = 32, qrY = footY + (footH - qrBox) / 2
  ctx.fillStyle = "#ffffff"
  roundRect(ctx, qrX, qrY, qrBox, qrBox, 14)
  ctx.fill()
  ctx.strokeStyle = "#c4c6d1"
  ctx.stroke()
  const qrImg = await loadImg(p.qr).catch(() => null)
  if (qrImg) ctx.drawImage(qrImg, qrX + 10, qrY + 10, qrBox - 20, qrBox - 20)

  ctx.fillStyle = "#002555"
  ctx.font = "600 28px system-ui, -apple-system, sans-serif"
  ctx.fillText("Scan QR untuk lihat menu", qrX + qrBox + 24, footY + 90)
  ctx.fillStyle = "#43474f"
  ctx.font = "400 23px system-ui, -apple-system, sans-serif"
  ctx.fillText("Direktori UMKM · KKN Tematik 2026", qrX + qrBox + 24, footY + 128)

  ctx.restore()
  return new Promise((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("Gagal membuat gambar"))), "image/png"))
}

export function ProfileShare(props: ShareCardProps) {
  const { businessName, slug, url, qr, subtitle, statusLabel, isOpen, hours, address, bannerUrl, photoUrl } = props
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false) }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  async function salin() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast.success("Tautan profil disalin.")
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error(`Tautan: ${url}`)
    }
  }

  async function unduhKartu() {
    setBusy(true)
    try {
      const blob = await renderShareCardBlob(props)
      const obj = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = obj
      a.download = `kartu-${slug}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(obj), 2000)
      toast.success("Gambar kartu profil disimpan.")
    } catch {
      const a = document.createElement("a")
      a.href = qr
      a.download = `qr-${slug}.png`
      a.click()
      toast.success("QR Code disimpan.")
    } finally {
      setBusy(false)
    }
  }

  async function bagikanKartu() {
    setBusy(true)
    try {
      const blob = await renderShareCardBlob(props).catch(() => null)
      const file = blob ? new File([blob], `kartu-${slug}.png`, { type: "image/png" }) : null
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: `${businessName} - UMKM Medokan Semampir`, url, files: [file] })
      } else if (navigator.share) {
        await navigator.share({ title: `${businessName} - UMKM Medokan Semampir`, url })
      } else {
        await navigator.clipboard.writeText(url)
        toast.success("Tautan profil disalin.")
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error("Tidak dapat membagikan saat ini.")
    } finally {
      setBusy(false)
    }
  }

  const cover = bannerUrl ?? photoUrl

  return (
    <>
      <div className="profile-share-box">
        <div className="profile-qr-card">
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL QR Code */}
          <img src={qr} alt={`QR Code profil ${businessName}`} width={160} height={160} />
        </div>
        <div className="profile-share-actions">
          <button type="button" className="profile-btn-navy" onClick={() => setOpen(true)}>
            <Share2 size={17} aria-hidden="true" />
            <span>Bagikan Gambar</span>
          </button>
          <button type="button" className="profile-btn-tonal" onClick={salin}>
            {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
            <span>{copied ? "Tautan Disalin" : "Salin Tautan"}</span>
          </button>
        </div>
      </div>

      {open && (
        <div
          className="profile-share-modal"
          data-lenis-prevent=""
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Kartu Gambar Profil"
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(false) }}
        >
          <div className="profile-share-dialog">
            <div className="profile-share-dialog-head">
              <span>Pratinjau Kartu Gambar</span>
              <button type="button" className="profile-modal-close" aria-label="Tutup pratinjau kartu" onClick={() => setOpen(false)}>
                <X size={19} />
              </button>
            </div>

            <div className="profile-share-card">
              <div className="profile-share-card-banner">
                {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau kartu */}
                {cover && <img src={cover} alt={`Foto usaha ${businessName}`} />}
                <div className="profile-share-card-shade" />
                <div className="profile-share-card-badges">
                  <span className="profile-share-card-tag">UMKM Medokan Semampir</span>
                  {statusLabel && <span className={`profile-status-pill ${isOpen ? "is-open" : ""}`}>{statusLabel}</span>}
                </div>
              </div>

              <div className="profile-share-card-body">
                <div className="profile-share-card-id">
                  <div className="profile-share-card-avatar">
                    {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau kartu */}
                    {photoUrl ? <img src={photoUrl} alt={businessName} /> : <Store size={24} />}
                  </div>
                  <div className="profile-share-card-title">
                    <h3>{businessName}</h3>
                    {subtitle && <p>{subtitle}</p>}
                  </div>
                </div>

                {(hours || address) && (
                  <div className="profile-share-card-meta">
                    {hours && <div><Clock3 size={15} /><span>{hours}</span></div>}
                    {address && <div><MapPin size={15} /><span>{address}</span></div>}
                  </div>
                )}
              </div>

              <div className="profile-share-card-foot">
                <div className="profile-share-card-qr">
                  {/* eslint-disable-next-line @next/next/no-img-element -- data URL QR */}
                  <img src={qr} alt="" width={56} height={56} />
                </div>
                <div>
                  <strong>Scan QR untuk lihat menu</strong>
                  <span>Direktori UMKM · KKN Tematik 2026</span>
                </div>
              </div>
            </div>

            <div className="profile-share-modal-btns">
              <button type="button" className="profile-share-send" disabled={busy} onClick={bagikanKartu}>
                <Share2 size={17} aria-hidden="true" />
                <span>Bagikan</span>
              </button>
              <button type="button" className="profile-share-save" disabled={busy} onClick={unduhKartu}>
                <Download size={17} aria-hidden="true" />
                <span>Simpan Gambar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
