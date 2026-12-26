# Uji browser (end-to-end)

Membuka website di Chrome sungguhan dan mengklik seperti pengguna: semua halaman publik dan dashboard,
pengalihan login, penolakan akses tanpa login, ekspor, serta alur isi data uji sampai kirim verifikasi.

**Jangan jalankan terhadap database sungguhan.** Uji ini membuat data baru.

```bash
# 1. Database uji terpisah (sekali saja)
createdb umkm_medokan_e2e
export DATABASE_URL="postgresql://postgres@localhost:5432/umkm_medokan_e2e?schema=public"
export SUPER_ADMIN_EMAIL=admin@uji.local SUPER_ADMIN_PASSWORD=sandi-uji-123 SUPER_ADMIN_NAME="Admin Uji"
npm run db:deploy && npm run db:seed && npm run db:demo

# 2. Build dengan tombol "Isi data uji" aktif, lalu jalankan di port 3100
NEXT_PUBLIC_ISI_UJI=1 npm run build
npx next start -p 3100

# 3. Di terminal lain
E2E_EMAIL=admin@uji.local E2E_PASSWORD=sandi-uji-123 npm run test:e2e
```

Bila Chrome tidak terpasang, jalankan `npx playwright install chromium` lalu tambahkan `E2E_CHANNEL=chromium`.
Login dibatasi 5 kali gagal per 15 menit, jadi isi email dan sandi dengan benar.
