import { SettingsForm } from "@/features/pengaturan/components/settings-form"
import { PageHeader } from "@/components/admin/page-header"
import { requireUser } from "@/lib/auth"
import { getSettings } from "@/features/pengaturan/pengaturan.schema"

export default async function Page() {
  await requireUser("settings.manage")
  return <><PageHeader title="Pengaturan" text="Konten website publik dan kriteria kurasi." /><SettingsForm value={await getSettings()} /></>
}
