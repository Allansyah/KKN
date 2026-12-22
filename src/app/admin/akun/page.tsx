import { PasswordForm } from "@/components/admin/manage-forms"
import { PageHeader } from "@/components/admin/page-header"
import { requireUser } from "@/lib/auth"

export default async function Page() {
  const u = await requireUser()
  return <><PageHeader title="Akun saya" text={`${u.name}, ${u.email}`} /><PasswordForm /></>
}
