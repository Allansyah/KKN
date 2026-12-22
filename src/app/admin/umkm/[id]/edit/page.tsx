import { notFound, redirect } from "next/navigation"
import { PageHeader } from "@/components/admin/page-header"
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
    <>
      <div className="mx-auto max-w-6xl">
        <PageHeader title={s.ada ? `Edit ${s.initial.businessName}` : "Data UMKM baru"} text={s.bisaKirim ? undefined : "Data ini sudah dikirim atau diputuskan. Perubahan berlaku setelah Anda menekan Simpan."} />
      </div>
      <UmkmForm key={id} id={id} userId={user.id} {...s} selesai={`/admin/umkm/${id}`} halaman />
    </>
  )
}
