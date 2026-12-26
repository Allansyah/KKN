import Link from "next/link"
import Image from "next/image"
import { Archive, ArrowRight, BadgeCheck, ClipboardClock, Eye, LockKeyhole, Monitor, Plus, ShieldCheck, Smartphone, Store } from "lucide-react"
import { ActionButton } from "@/components/admin/action-button"
import { LocalDrafts } from "@/features/survei/components/local-drafts"
import { unlockStaff } from "@/features/pengguna/pengguna.actions"
import { adaPeta } from "@/features/publik/publik.service"
import { requireUser } from "@/lib/auth"
import { VERIFICATION_LABEL } from "@/lib/labels"
import { getLockedStaff } from "@/lib/login-lock"
import { can, seesUmkm } from "@/lib/permissions"
import { flat, type SearchParams } from "@/lib/search-params"
import { dashboardData } from "./dashboard-data"
import { dashboardPeriod } from "./period"
import { TrendChart } from "./trend-chart"
import { DetailedDashboard } from "./detail"
import "./dashboard.css"

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser()
  const query = await flat(searchParams)
  if (query.rinci === "1") return <><Link className="dash-back" href="/admin/dashboard">← Kembali ke ringkasan</Link><DetailedDashboard /></>
  const period = dashboardPeriod(query.periode)
  const manageStaff = can(user, "user.manage")
  const verify = can(user, "umkm.verify")
  const [s, locked, mapEnabled] = await Promise.all([
    dashboardData(user, period), manageStaff ? getLockedStaff() : [], adaPeta(),
  ])
  const queue = verify ? "/admin/verifikasi" : "/admin/umkm?verification=PENDING"
  const isoDay = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(d)
  const dates = new URLSearchParams({ from: isoDay(period.start), to: isoDay(new Date(period.end.getTime() - 1)) })
  const metrics = [
    { label: "UMKM Terverifikasi", value: s.verified, Icon: BadgeCheck, detail: `Dari ${s.total} UMKM terdata`, href: `/admin/umkm?verification=VERIFIED&${dates}` },
    { label: "Total Produk Lokal", value: s.products, Icon: Archive, detail: `${s.publicProducts} tayang di katalog publik`, href: "/admin/produk" },
    { label: "Menunggu Verifikasi", value: s.pending, Icon: ClipboardClock, detail: s.pending ? "Perlu diperiksa" : "Antrean periode ini kosong", href: `/admin/umkm?verification=PENDING&${dates}` },
  ]
  const staff = locked[0]
  return <div className="dash">
    <div className="dash-intro"><div>
      <h1>Selamat datang, {user.name}</h1>
      <p>{manageStaff ? "Pantau verifikasi UMKM, sebaran wilayah RW, dan status akses petugas." : "Pantau perkembangan pendataan UMKM dan antrean verifikasi Anda."}</p>
    </div><div className="dash-actions">
      {can(user, "umkm.create") && <>
        <Link className="dash-btn dash-navy" href="/survei" prefetch={false}><Smartphone size={15}/>Mode Survei</Link>
        <Link className="dash-btn" href="/admin/umkm/baru" prefetch={false}><Monitor size={15}/>Input di Komputer</Link>
      </>}
      {seesUmkm(user) && <Link className="dash-btn" href="/admin/umkm">{can(user, "umkm.create") || can(user, "umkm.editAll") ? "Kelola" : "Lihat"} Data UMKM <Store size={15}/></Link>}
      {verify && <Link className="dash-btn dash-blue" href={queue}>Periksa Antrean ({s.queueTotal}) <Plus size={15}/></Link>}
    </div></div>
    <LocalDrafts userId={user.id}/>
    <section className="dash-metrics" aria-label={`Ringkasan pendataan ${period.selected.label}`}>
      {metrics.map(({ label, value, Icon, detail, href }, i) =>
        <Link className="dash-panel dash-metric" key={label} href={href}>
          <span className="dash-metric-title"><Icon size={15}/>{label}<ArrowRight size={13}/></span>
          <strong>{value.toLocaleString("id-ID")}</strong><small>{detail}</small>
          <span className="dash-bars" aria-hidden="true">{s.bars[i].map((count, index) =>
            <i key={index} style={{ height: `${count ? 8 + 32 * count / Math.max(...s.bars[i]) : 3}px`, opacity: count ? .6 + index * .05 : .23 }}/>)}</span>
        </Link>)}
    </section>
    <div className="dash-grid">
      <section className="dash-panel dash-chart"><div className="dash-panel-head">
        <h2>Pertumbuhan Pendataan UMKM</h2>
        <span className="dash-legend"><span>Terverifikasi</span><span>Survei Masuk</span></span>
      </div><TrendChart data={s.trend}/></section>
      <section className="dash-panel dash-areas"><div className="dash-panel-head">
        <h2>Wilayah Teratas</h2>{mapEnabled && <Link className="dash-mini" href="/peta">Lihat Peta</Link>}
      </div>{s.areas.length ? s.areas.map(area => {
        const share = Math.round(1000 * area.total / s.total) / 10
        return <Link className="dash-area" href={`/admin/umkm?area=${area.rw}&${dates}`} key={area.rw}>
          <span>RW {area.rw}<ArrowRight size={13} aria-hidden="true"/></span><strong>{area.total} UMKM</strong>
          <small>{share.toLocaleString("id-ID")}% dari total <span>{area.pending ? `${area.pending} menunggu` : "Antrean kosong"}</span></small>
          <progress value={area.total} max={s.total} aria-label={`Porsi UMKM RW ${area.rw}`}/>
        </Link>
      }) : <p className="dash-empty">Belum ada data RW pada periode ini.</p>}</section>
      <section className="dash-panel dash-recent"><div className="dash-panel-head">
        <h2>Antrean &amp; UMKM Terbaru</h2><Link className="dash-mini" href={queue}>Semua Antrean</Link>
      </div>{s.recent.length ? <div className="dash-cards">{s.recent.map(u =>
        <Link className="dash-card" href={`/admin/umkm/${u.id}`} key={u.id}>
          <div className="dash-photo">{u.images[0] ? <Image unoptimized src={u.images[0].imageUrl} alt="" fill sizes="(max-width: 600px) 90vw, 220px"/> : <Store size={30}/>}
            <span data-status={u.verificationStatus}>{u.verificationStatus === "PENDING" ? "Menunggu" : VERIFICATION_LABEL[u.verificationStatus]}</span>
          </div><div className="dash-caption"><strong>{u.businessName}</strong><small>{[u.ownerName || u.category?.name, u.rw && `RW ${u.rw}`].filter(Boolean).join(" · ")}</small></div>
        </Link>)}</div> : <p className="dash-empty">Belum ada UMKM yang didata pada periode ini.</p>}</section>
      {manageStaff ? <section className="dash-panel dash-security">
        <span className="dash-security-icon">{staff ? <LockKeyhole size={20}/> : <ShieldCheck size={22}/>}</span>
        <h2>{staff ? `${locked.length} Akun Petugas Terkunci` : "Akses Petugas Aman"}</h2>
        <p>{staff ? `Akses masuk ${staff.name} terkunci sementara setelah beberapa percobaan masuk gagal.` : "Tidak ada akun petugas aktif yang terkunci karena percobaan masuk gagal."}</p>
        {staff ? <ActionButton action={unlockStaff.bind(null, staff.id)} success="Kunci akses petugas berhasil dibuka." confirm={{ title: "Buka kunci akses", text: `Izinkan ${staff.name} mencoba masuk kembali?` }}>Buka Kunci Akses</ActionButton> : <Link className="dash-btn" href="/admin/pengguna">Kelola Pengguna</Link>}
      </section> : !can(user, "umkm.create") ? <section className="dash-panel dash-security"><span className="dash-security-icon"><Eye size={20}/></span><h2>Akses Lihat Saja</h2>
        <p>Akun ini untuk memantau perkembangan pendataan. Data tidak dapat diubah dari akun ini.</p>
        {can(user, "report.view") && <Link className="dash-btn" href="/admin/laporan">Buka Laporan</Link>}
        {can(user, "umkm.viewAll") && <Link className="dash-mini" href="/admin/umkm">Lihat Data UMKM</Link>}</section>
      : <section className="dash-panel dash-security"><span className="dash-security-icon"><Smartphone size={20}/></span><h2>Pendataan Saya</h2>
        <p>Gunakan Mode Survei untuk mendata di lapangan (mendukung simpan draf offline).</p>
        {can(user, "umkm.create") && <Link className="dash-btn" href="/survei" prefetch={false}><Smartphone size={15}/>Buka Mode Survei</Link>}
        <Link className="dash-mini" href={`/admin/umkm?enumerator=${user.id}`}>Lihat Data Saya</Link></section>}
    </div>
    {s.unfinished.length > 0 && <section className="dash-panel dash-drafts"><h2>Data Anda yang belum selesai</h2>{s.unfinished.map(u =>
      <Link href={`/survei/isi?id=${u.id}`} key={u.id}>{u.businessName}<small>{VERIFICATION_LABEL[u.verificationStatus]}</small></Link>)}</section>}
    <div className="dash-bottom">
      {can(user, "report.view") && <Link className="dash-mini" href="/admin/dashboard/statistik">Statistik UMKM</Link>}
      <Link className="dash-mini" href="/admin/dashboard?rinci=1">Ringkasan lengkap <Plus size={13}/></Link>
    </div>
  </div>
}
