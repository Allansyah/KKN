import type { Metadata } from "next"
import { Partners } from "@/components/layout/logos"
import { PageHead } from "@/components/layout/page-head"
import { getSettings } from "@/features/pengaturan/pengaturan.schema"

export const metadata: Metadata = { title: "Tentang" }

function Bagian({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-16 gap-y-4 border-b py-12 last:border-b-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:py-20">
      <h2 className="text-section font-extrabold text-navy">{title}</h2>
      <div className="max-w-[62ch] text-lead">{children}</div>
    </section>
  )
}

export default async function Page() {
  const s = await getSettings()
  const kontak = [["Alamat", s.contactAddress], ["Telepon", s.contactPhone], ["Email", s.contactEmail]].filter(([, v]) => v)
  return (
    <>
      <PageHead title="Tentang sistem ini" text={<span className="whitespace-pre-line">{s.about}</span>} />
      <div className="wadah py-6">
        <Bagian title="Tujuan pendataan">
          <ul className="flex flex-col gap-4">
            <li>Menyimpan data UMKM kelurahan secara terpusat dan terstruktur.</li>
            <li>Membantu warga menemukan produk dan usaha di sekitarnya.</li>
            <li>Memberi kelurahan gambaran kebutuhan pendampingan usaha.</li>
          </ul>
        </Bagian>
        <Bagian title="Data pemilik usaha">
          <p>Usaha hanya ditampilkan setelah diverifikasi dan disetujui pemiliknya. Foto, nomor WhatsApp, media sosial, nama, dan lokasi masing-masing memerlukan persetujuan terpisah.</p>
          <p className="mt-5">Pemilik bisa meminta perubahan atau penarikan data kepada pengelola. Website ini tidak memproses pembayaran dan tidak menerbitkan izin usaha.</p>
        </Bagian>
        <Bagian title="Wilayah"><p className="whitespace-pre-line">{s.profile}</p></Bagian>
        <Bagian title="Pengelola">
          <p>{s.manager}</p>
          {kontak.length > 0 && <dl className="mt-4 grid gap-2 sm:grid-cols-[7rem_minmax(0,1fr)]">{kontak.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>)}</dl>}
        </Bagian>
        <Bagian title="Didukung oleh"><Partners /></Bagian>
      </div>
    </>
  )
}
