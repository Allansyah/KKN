import { PasswordForm } from "@/features/auth/components/password-form"
import { PageHeader } from "@/components/admin/page-header"
import { requireUser } from "@/lib/auth"

export default async function Page() {
  const u = await requireUser()
  return <><PageHeader title="Akun saya" text={`${u.name}, ${u.email}`} /><PasswordForm /></>
}
