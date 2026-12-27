# Migrasi SPIDER GORUT ke Supabase

Konfigurasi ini menghubungkan dashboard, ranking, insight, dan detail inovasi ke Data API Supabase. Aplikasi membaca tiga tabel melalui server Next.js dan tidak menjalankan migrasi saat dinyalakan.

## Sebelum migrasi

- Gunakan proyek Supabase tujuan dan periksa riwayat migrasinya. Keempat SQL asli membuat objek baru, sehingga tidak boleh diterapkan ulang pada skema yang sudah memuat objek tersebut.
- **Matikan pendaftaran publik di Supabase Auth sampai admin yang Anda kenal siap.** Trigger `bootstrap_first_admin` menjadikan akun yang baru dibuat sebagai admin setiap kali belum ada admin. Buat akun tersebut dari dashboard setelah migrasi, lalu periksa `public.user_roles`. Jika akun sudah ada sebelum migrasi, trigger tidak berjalan untuk akun lama. Pengaturan `enable_signup = false` di `config.toml` berlaku untuk pengembangan lokal.
- Bucket `bukti` bersifat publik. Kebijakan SQL juga mengizinkan pembacaan daftar objek. Gunakan hanya untuk berkas yang boleh diakses publik. [Panduan bucket Supabase](https://supabase.com/docs/guides/storage/buckets/fundamentals)

## Memasang skema

Gunakan Supabase CLI 3 dari direktori utama proyek. Ganti `PROJECT_REF_ANDA` dengan referensi proyek tujuan. Langkah berikut memeriksa perubahan sebelum diterapkan.

```sh
npx supabase@3 login
npx supabase@3 link --project-ref PROJECT_REF_ANDA
npx supabase@3 migration list --remote
npx supabase@3 db push --remote --dry-run
```

Folder [migrations](migrations/) berisi empat berkas asli yang diurutkan berdasarkan waktu dan dua berkas tambahan. [data_api_grants](migrations/20260506013247_data_api_grants.sql) memberikan akses baca ke tiga tabel publik untuk `anon`. [tidy_access_rules](migrations/20261227020000_tidy_access_rules.sql) memindahkan `has_role` ke skema `private` supaya tidak bisa dipanggil lewat API, dan memisahkan aturan tulis admin per aksi. Pengguna terautentikasi tetap tunduk pada kebijakan RLS untuk penulisan dan akses peran. Lihat [izin Data API](https://supabase.com/docs/guides/api/securing-your-api).

Setelah memastikan tujuan dan daftar migrasi, pilih satu perintah berikut.

| Keperluan | Perintah |
| --- | --- |
| Hanya struktur dan kebijakan akses | `npx supabase@3 db push --remote` |
| Struktur beserta data awal pada proyek kosong | `npx supabase@3 db push --remote --include-seed` |

[Data awal](seed.sql) memuat 20 indikator, 67 inovasi, dan 291 nilai yang memiliki skor atau keterangan. Pasangan yang tidak ada dinilai nol oleh aplikasi. Data awal memakai `ON CONFLICT DO NOTHING` dan tidak menyalin akun atau isi berkas bukti. Jangan gabungkan data awal dengan data proyek lain yang memakai ID sama.

Jika salinan JSON lokal berubah, `node scripts/prepare-seed.mjs` dapat membuat ulang `supabase/seed.sql`. Perintah ini hanya menulis file di komputer. [Panduan migrasi](https://supabase.com/docs/guides/deployment/database-migrations) dan [pengisian data awal](https://supabase.com/docs/guides/local-development/seeding-your-database).

## Menghubungkan aplikasi

1. Ambil Project URL dan [publishable key](https://supabase.com/docs/guides/getting-started/api-keys) dari proyek tujuan. Isi berkas `.env` di direktori utama. Untuk instalasi baru yang belum memiliki berkas ini, salin [contoh konfigurasi](../.env.example).
2. Gunakan format berikut dengan nilai asli dari proyek Anda.

```dotenv
SUPABASE_URL=https://PROJECT_REF_ANDA.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_GANTI_DENGAN_KEY_ANDA
SPIDER_PERIOD="2026 · Q2"
```

3. Jalankan ulang `npm run dev`, buka [localhost:3002](http://localhost:3002), lalu cocokkan data pada ranking dan detail. Perubahan database terlihat saat halaman dimuat ulang.

Untuk proyek yang masih memakai kunci lama, gunakan `SUPABASE_ANON_KEY` sebagai pengganti publishable key. Aplikasi tidak memerlukan kata sandi database, secret key, atau `service_role`. Periksa juga `.env.local` dan variabel lingkungan proses jika nilainya berbeda dari `.env`.

- Kedua nilai koneksi kosong mengaktifkan salinan JSON lokal. Konfigurasi yang tidak lengkap, koneksi gagal, atau tabel kosong menampilkan pesan tanpa mengganti data Supabase dengan salinan.
- Kolom periode dan status kritis tidak ada dalam skema. `SPIDER_PERIOD` hanya mengatur label. Periode yang kosong dan angka Status Kritis ditampilkan sebagai tanda pisah dalam mode Supabase.
- Kolom `bukti` dapat berisi URL penuh, keterangan, atau lokasi seperti `1/dokumen.pdf` dalam bucket `bukti`. URL di data awal menunjuk ke bucket `bukti` proyek `reefxwptyhoyamajtrhk`. Untuk proyek lain, salin berkasnya dan perbarui nilainya.
- Halaman `/auth` dan `/admin` memakai Supabase Auth proyek ini. Akun situs asal tidak ikut dipindahkan. Lihat [login dan panel admin](../README.md#login-dan-panel-admin).
