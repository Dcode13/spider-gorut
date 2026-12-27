# SPIDER GORUT

Salinan lokal [Dashboard Inovasi Daerah Gorontalo Utara](https://gorut-spider.lovable.app/) menggunakan [AI Website Cloner Template dari JCodesMore](https://github.com/JCodesMore/ai-website-cloner-template/tree/d0aa509f43e6f73a06ec391f88f8ab4c2a8aa79c), Next.js 16, React 19, TypeScript, Tailwind CSS 4, GSAP, dan Three.js. Tampilannya sudah dirancang ulang dan tidak lagi meniru situs asal.

## Menjalankan aplikasi

Template menggunakan Node.js 24 dan npm. Untuk pemasangan baru, jalankan `npm ci` di direktori proyek. Setelah itu, jalankan perintah berikut dan buka [dashboard lokal](http://localhost:3002).

```sh
npm run dev
```

## Koneksi Supabase

Ikuti [panduan migrasi Supabase](supabase/README.md) untuk memasang tabel, aturan akses, bucket bukti, dan data awal opsional. Isi `SUPABASE_URL` dan `SUPABASE_PUBLISHABLE_KEY` di `.env`, lalu jalankan ulang server. Lihat [.env.example](.env.example). Jangan memasukkan password database atau kunci admin.

Jika kedua nilai kosong, aplikasi memakai data lokal. Saat Supabase aktif, server membaca data terbaru setiap kali halaman dimuat.

**Sebelum migrasi, nonaktifkan pendaftaran publik sampai admin pertama siap.** SQL bawaan memberikan peran admin kepada pengguna baru jika belum ada admin.

## Login dan panel admin

Login memakai akun Supabase Auth di proyek tujuan. Akun dari situs asal tidak ikut dipindahkan dan halaman pendaftaran tidak disediakan.

1. Buka Authentication lalu Users di dashboard Supabase, kemudian pilih Add user. Akun pertama otomatis menjadi admin.
2. Masuk melalui `/auth`. Panel admin berisi dua bagian, yaitu indikator di `/admin` dan inovasi di `/admin/inovasi`.
3. Akun berikutnya menjadi akun biasa. Untuk menjadikannya admin, tambahkan baris di tabel `user_roles` dengan `user_id` akun tersebut dan `role` bernilai `admin`.

Dari daftar inovasi, ikon papan catatan membuka nilai, bukti, dan catatan per indikator.

- Inovasi baru mendapat ID mulai 1001, dan ID yang disarankan untuk indikator baru juga mulai 1001, supaya tidak bertabrakan dengan ID dari situs asal saat sinkronisasi.
- Nilai berkisar 0 sampai 3. Bukti dapat berupa PDF hingga 50 MB, tautan, atau keterangan.
- PDF diunggah langsung dari browser ke bucket `bukti` yang bersifat publik. Jangan unggah dokumen rahasia.
- Mengganti atau menghapus bukti juga menghapus PDF lamanya, kecuali masih dipakai baris lain. Menghapus indikator atau inovasi ikut menghapus nilai dan PDF terkait. Data yang dihapus tidak dapat dikembalikan dari aplikasi.

Izin menulis diperiksa di server dan oleh kebijakan RLS di database. Sesi disimpan dalam cookie HTTP-only.

## Halaman

| Situs sumber | Rute lokal | Fungsi |
| --- | --- | --- |
| [Dashboard](https://gorut-spider.lovable.app/) | `/` | Relief wilayah, ringkasan status, dua grafik, dan daftar inovasi |
| [Ranking](https://gorut-spider.lovable.app/ranking) | `/ranking` | Peringkat berdasarkan total skor, dengan pencarian dan saringan status |
| [Insight](https://gorut-spider.lovable.app/insight) | `/insight` | Skor semua inovasi, indikator terlemah, dan peta kelengkapan |
| [Contoh detail](https://gorut-spider.lovable.app/innovation/1) | `/innovation/[id]` | Skor, prioritas, rekomendasi, progres, dan tautan bukti per inovasi |
| [Login](https://gorut-spider.lovable.app/auth) | `/auth` | Masuk dengan akun Supabase |
| Admin | `/admin`, `/admin/inovasi`, `/admin/inovasi/[id]` | Kelola indikator, inovasi, nilai, dan bukti, khusus admin |

Pilih nama inovasi atau panah pada baris tabel untuk membuka detail. Geser tabel indikator ke samping di layar kecil. Arahkan penunjuk atau ketuk grafik di halaman Insight untuk melihat nilai lengkap.

## Tampilan

- Warna, huruf, dan ukuran sudut diatur di [src/app/globals.css](src/app/globals.css). Huruf Archivo (lisensi OFL) disimpan di `src/app/fonts`.
- [relief-scene.ts](src/components/sites/gorut-spider/relief-scene.ts) menggambar relief dengan Three.js dari `field.png` (elevasi, batas wilayah, jarak pantai) dan `shade.webp` (bayangan dan garis kontur). Sudut kamera dan nama tempat ada di [relief.tsx](src/components/sites/gorut-spider/relief.tsx).
- Tanpa WebGL, gambar diam `relief.webp` atau `relief-tegak.webp` menggantikan relief. Komputer lambat mendapat resolusi lebih rendah, lalu relief berhenti bergerak.
- Animasi GSAP ada di [motion.tsx](src/components/sites/gorut-spider/motion.tsx) dan dipasang lewat atribut seperti `data-title` atau `data-grow`. Animasi mati jika pengguna memilih gerakan minimal.
- Sumber gambar: [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) untuk elevasi, BPS melalui [geoBoundaries](https://www.geoboundaries.org/) (CC BY 3.0 IGO) untuk batas wilayah, OpenStreetMap untuk lokasi tempat, [lambang daerah](https://commons.wikimedia.org/wiki/File:Kabupaten_Gorontalo_Utara.jpg) (domain publik), dan [foto Pulau Saronde](https://commons.wikimedia.org/wiki/File:Pantai_Pulau_Saronde.jpg) oleh Ridwan Djafar (CC BY-SA 4.0). Keterangan sumber di situs perlu dipertahankan.
- Arah desain mengacu pada [taste-skill](https://github.com/Leonxlnx/taste-skill) dan [hallmark](https://github.com/Nutlope/hallmark).
- Kode tampilan lama tersimpan di `docs/backup/tema-lama-2026-12-27.tar.gz`.

## Data lokal dan pembaruan

[Data lokal](src/data/spider.json) diambil pada 27 Desember 2026 WITA. Salinan awal memuat 67 inovasi dan 20 indikator. Periode yang tercantum di situs adalah 2026 · Q2 dan tahun pengajuan yang ditampilkan adalah 2025. Tanggal pengambilan tertulis di bagian atas dashboard dan periode di kaki halaman.

Pembaruan dilakukan secara manual. Untuk mengambil data terbaru, pasang Chromium Playwright sekali apabila belum tersedia, lalu jalankan sinkronisasi.

```sh
npx playwright install chromium
npm run sync:data
```

[Skrip sinkronisasi](scripts/sync-data.mjs) membuka dashboard publik tanpa login, membaca respons yang digunakan halaman, dan membandingkan total serta progres setiap inovasi dengan tabel di situs. Jika pemeriksaan gagal, data lama tetap tersedia.

Jika `SUPABASE_URL` di `.env` mengarah ke proyek SPIDER GORUT, perintah yang sama juga menyalin PDF baru ke bucket `bukti` dan memperbarui database melalui login Supabase CLI (`npx supabase@3 login`).

- Hanya baris yang berubah di situs asal sejak sinkronisasi terakhir yang ditulis.
- Baris yang juga sudah diubah di Supabase dipertahankan dan disebutkan di terminal.
- Data yang hilang dari situs asal tidak dihapus dari Supabase. PDF yang sudah dihapus admin tidak disalin ulang.
- Jika database gagal diperbarui, `spider.json` tidak berubah. Jalankan ulang perintahnya setelah masalah teratasi.

Untuk produksi, jalankan ulang build dan mulai ulang server setelah sinkronisasi.

Skor dan peringkat dihitung di [src/lib/spider.ts](src/lib/spider.ts). Dokumen arsitektur digunakan sebagai acuan. Aplikasi tidak mengubah database sumber atau menyimpan kata sandi. Tautan bukti mengarah ke salinan berkas di bucket `bukti` proyek Supabase SPIDER GORUT. `npm run sync:data` menyalin PDF bukti yang belum ada ke bucket itu dan mengganti alamatnya secara otomatis. Berkas yang gagal disalin tetap memakai alamat situs asal, disebutkan di terminal, dan dicoba lagi pada sinkronisasi berikutnya.

## Pengujian

- `npm run check` menjalankan ESLint, TypeScript, dan build produksi.
- `npm run test:browser` menjalankan pengujian Chromium dengan server lokal aktif dan data JSON bawaan. Gunakan `BASE_URL` jika alamat server berbeda.
- Gambar pembanding berikut menunjukkan tampilan lama sebelum dirancang ulang: [desktop](docs/design-references/gorut-spider/comparison-1440.png), [ponsel](docs/design-references/gorut-spider/comparison-390.png), dan [catatan implementasi](docs/research/gorut-spider/README.md).

Lisensi MIT [template](LICENSE) tetap disertakan. Identitas visual, data publik, dan dokumen bukti berasal dari SPIDER GORUT.
