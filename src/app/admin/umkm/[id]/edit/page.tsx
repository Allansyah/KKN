import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { UmkmForm } from "@/features/survei/components/umkm-form"
import { requireUser } from "@/lib/auth"
import { loadSurvey } from "@/features/survei/survei.service"

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser()
  const { id } = await params
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) notFound()
  const s = await loadSurvey(user, id)
  if (!s) redirect(`/admin/umkm/${id}`)

  return (
    <div className="umkm-edit-page">
      <header className="umkm-edit-head">
        <Link href="/admin/umkm" className="umkm-edit-back">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Kembali ke Data UMKM</span>
        </Link>
        <h1>{s.ada ? `Edit ${s.initial.businessName}` : "Tambah Data UMKM Baru"}</h1>
        <p>
          {s.bisaKirim
            ? "Lengkapi data usaha per bagian formulir. Draft tersimpan otomatis sebelum dikirim untuk verifikasi."
            : "Data ini sudah dikirim atau diputuskan. Perubahan berlaku setelah Anda menekan Simpan."}
        </p>
      </header>

      <UmkmForm key={id} id={id} userId={user.id} {...s} selesai={`/admin/umkm/${id}`} halaman />
    </div>
  )
}
