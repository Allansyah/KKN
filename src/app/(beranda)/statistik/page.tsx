import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { DirectoryShell, getDirectoryContext } from "@/features/publik/components/directory/directory-shell"
import { statistikPublik } from "@/features/publik/publik.service"
import "./statistik.css"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  title: "Statistik UMKM",
  description: "Jumlah UMKM terverifikasi di Kelurahan Medokan Semampir per kategori, per RW, dan per bulan.",
}

const angka = (n: number) => n.toLocaleString("id-ID")

/** Batang mendatar: satu warna (besaran), nilai ditulis di ujung batang, jadi tidak perlu legenda. */
function Batang({ judul, ket, baris, satuan }: { judul: string; ket: string; baris: { label: string; jumlah: number; href?: string }[]; satuan: string }) {
  const maks = Math.max(1, ...baris.map((b) => b.jumlah))
  return (
    <section className="stat-card" aria-labelledby={`judul-${judul}`}>
      <h2 id={`judul-${judul}`}>{judul}</h2>
      <p className="stat-ket">{ket}</p>
      {baris.length ? (
        <ol className="stat-bars">
          {baris.map((b) => (
            <li key={b.label}>
              <span className="stat-bar-label">{b.href ? <Link href={b.href}>{b.label}</Link> : b.label}</span>
              <span className="stat-bar-track" aria-hidden="true"><span style={{ width: `${(b.jumlah / maks) * 100}%` }} /></span>
              <span className="stat-bar-val">{angka(b.jumlah)}<span className="sr-only"> {satuan}</span></span>
            </li>
          ))}
        </ol>
      ) : <p className="stat-kosong">Belum ada data.</p>}
    </section>
  )
}

export default async function StatistikPage() {
  const [context, s] = await Promise.all([getDirectoryContext(), statistikPublik()])
  const maksBulan = Math.max(1, ...s.bulan.map((b) => b.jumlah))
  const tanggal = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" })

  return (
    <DirectoryShell context={context}>
      <section className="stat-hero"><div className="home-wrap">
        <h1>Statistik UMKM Medokan Semampir</h1>
        <p>Dihitung otomatis dari UMKM yang sudah diverifikasi kelurahan dan setuju profilnya ditampilkan. Data per {tanggal}.</p>
      </div></section>

      <div className="home-wrap stat-body">
        <ul className="stat-tiles" aria-label="Ringkasan">
          <li><strong>{angka(s.umkm)}</strong><span>UMKM terverifikasi</span></li>
          <li><strong>{angka(s.produk)}</strong><span>Produk</span></li>
          <li><strong>{angka(s.jasa)}</strong><span>Layanan jasa</span></li>
          <li><strong>{angka(s.rw.length)}</strong><span>RW tercakup</span></li>
        </ul>

        {s.umkm === 0 ? (
          <p className="stat-card stat-kosong">Belum ada UMKM yang terbit. Statistik akan muncul setelah data diverifikasi kelurahan.</p>
        ) : (
          <div className="stat-grid">
            <Batang judul="Per kategori usaha" ket="Jumlah UMKM di setiap kategori. Klik kategori untuk melihat daftarnya." satuan="UMKM"
              baris={s.kategori.map((k) => ({ label: k.name, jumlah: k.jumlah, href: `/umkm?category=${k.slug}` }))} />
            <Batang judul="Per wilayah RW" ket={`Jumlah UMKM di setiap RW.${s.tanpaRw ? ` ${angka(s.tanpaRw)} UMKM belum mencantumkan RW.` : ""}`} satuan="UMKM"
              baris={s.rw.map((r) => ({ label: `RW ${Number(r.rw)}`, jumlah: r.jumlah, href: `/umkm?area=${r.rw}` }))} />

            <section className="stat-card stat-wide" aria-labelledby="judul-bulan">
              <h2 id="judul-bulan">UMKM terbit per bulan</h2>
              <p className="stat-ket">Jumlah UMKM yang mulai tampil di website dalam 12 bulan terakhir.</p>
              <ol className="stat-cols">
                {s.bulan.map((b) => (
                  <li key={b.label}>
                    <span className="stat-col-val">{b.jumlah ? angka(b.jumlah) : ""}</span>
                    <span className="stat-col-track" aria-hidden="true"><span style={{ height: `${(b.jumlah / maksBulan) * 100}%` }} /></span>
                    <span className="stat-col-label">{b.label}<span className="sr-only">: {angka(b.jumlah)} UMKM</span></span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}

        <p className="stat-foot">
          <Link href="/umkm">Lihat semua UMKM<ArrowRight size={15} aria-hidden="true" /></Link>
        </p>
      </div>
    </DirectoryShell>
  )
}
