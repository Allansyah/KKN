import { SettingsForm } from "@/features/pengaturan/components/settings-form"
import { requireUser } from "@/lib/auth"
import { imageUrl } from "@/lib/storage"
import { getSettings } from "@/features/pengaturan/pengaturan.schema"

export default async function Page() {
  await requireUser("settings.manage")
  const s = await getSettings()
  return (
    <SettingsForm
      value={s}
      initialHeroPhotoUrl={s.heroPhotoKey ? imageUrl(s.heroPhotoKey) : null}
      initialAboutPhotoUrl={s.aboutPhotoKey ? imageUrl(s.aboutPhotoKey) : null}
    />
  )
}
