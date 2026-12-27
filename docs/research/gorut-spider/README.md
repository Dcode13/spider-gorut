# Catatan implementasi SPIDER GORUT

> Tampilan dirancang ulang pada 27 Desember 2026. Catatan di bawah menjelaskan versi lama yang meniru situs asal.

Pemeriksaan halaman publik dilakukan pada 27 Desember 2026 WITA dengan alur [clone-website](https://github.com/JCodesMore/ai-website-cloner-template/tree/d0aa509f43e6f73a06ec391f88f8ab4c2a8aa79c/.agents/skills/clone-website). Halaman dibuat ulang sebagai komponen React. Gambar pembanding hanya digunakan dalam dokumentasi.

Catatan ini merekam tahap awal penyalinan. Untuk pemakaian database tujuan, lihat [panduan Supabase](../../../supabase/README.md).

## Pemetaan kode

Seluruh rute sumber berasal dari [gorut-spider.lovable.app](https://gorut-spider.lovable.app/). Rute lokal mempertahankan jalur yang sama. Komponen berada di `src/components/sites/gorut-spider/`.

| Rute | Berkas utama | Komponen |
| --- | --- | --- |
| Semua halaman | `src/app/layout.tsx`, `src/app/globals.css` | `navigation.tsx`, `trophy.tsx` |
| `/` | `src/app/page.tsx` | `dashboard.tsx`, `charts.tsx`, `ranking-table.tsx` |
| `/ranking` | `src/app/ranking/page.tsx` | `ranking-table.tsx`, `tones.ts` |
| `/insight` | `src/app/insight/page.tsx` | `charts.tsx`, `chart-plots.tsx` |
| `/innovation/[id]` | `src/app/innovation/[id]/page.tsx` | `detail.tsx`, `tones.ts` |
| `/auth` | `src/app/auth/page.tsx` | `login-form.tsx` |
| `/admin` | `src/app/admin/page.tsx` | `indicator-manager.tsx`, `admin-ui.tsx` |
| `/admin/inovasi` | `src/app/admin/inovasi/page.tsx` | `innovation-manager.tsx` |
| `/admin/inovasi/[id]` | `src/app/admin/inovasi/[id]/page.tsx` | `assessment-manager.tsx` |

## Data dan aset

- Saat diperiksa, halaman publik mengambil data dari Supabase melalui `indikator`, `inovasi`, dan dua bagian `nilai_inovasi`. Tidak ada permintaan Google Sheets. Nilai nol tanpa bukti atau catatan disimpan secara implisit dan ditampilkan sebagai nol.
- `src/lib/spider.ts` menjumlahkan parameter kali bobot. Persentase total menggunakan bobot 37 dikali 3, sehingga nilai 98 setara 88,3%. Batang per indikator menggunakan skala empat poin, sehingga parameter 3 tampil sebagai 75%. Progres umum menghitung proporsi indikator bernilai positif.
- Urutan sumber dipertahankan ketika skor sama. Angka Status Kritis berasal dari kartu dashboard dan berbeda dari jumlah kategori Kurang. Tautan bukti tetap di penyimpanan publik sumber.
- Huruf mengikuti urutan CSS sumber, yaitu Space Grotesk dan Inter untuk judul serta Inter untuk isi, dengan cadangan huruf sistem. Browser sumber tidak mengunduh berkas font khusus. Hasil dapat sedikit berbeda sesuai font perangkat.
- Ikon menggunakan Lucide. Garis piala mengikuti SVG pada navigasi sumber, dan `src/app/icon.svg` memakai motif kilau dari merek. Latar, garis kisi, efek cahaya, dan animasi menggunakan CSS.

## Bukti visual dan interaksi

| Tampilan | Situs asal | Salinan lokal |
| --- | --- | --- |
| Dashboard 1440 × 950 | [Asal](../../design-references/gorut-spider/source-dashboard-1440.png) | [Lokal](../../design-references/gorut-spider/local-dashboard-1440.png) |
| Dashboard 390 × 844 | [Asal](../../design-references/gorut-spider/source-dashboard-390.png) | [Lokal](../../design-references/gorut-spider/local-dashboard-390.png) |
| Dashboard 1920 × 1080 | [Asal](../../design-references/gorut-spider/source-dashboard-1920.png) | [Lokal](../../design-references/gorut-spider/local-dashboard-1920.png) |
| Ranking 1440 | [Asal](../../design-references/gorut-spider/source-ranking-1440.png) | [Lokal](../../design-references/gorut-spider/local-ranking-1440.png) |
| Insight 1440 | [Asal](../../design-references/gorut-spider/source-insight-1440.png) | [Lokal](../../design-references/gorut-spider/local-insight-1440.png) |
| Detail 390 | [Asal](../../design-references/gorut-spider/source-innovation-1-390.png) | [Lokal](../../design-references/gorut-spider/local-innovation-1-390.png) |

Konten dibatasi pada 1280 piksel dengan jarak tepi 16, 24, atau 32 piksel. Mulai lebar 1024 piksel, navigasi samping selebar 256 piksel tetap terlihat ketika halaman digulir. Pada layar kecil navigasi menempel di atas. Grafik dan tabel menyesuaikan lebar. Tabel yang lebih lebar dari layar dapat digeser di dalam kartunya.

Hasil perbandingan mencakup 67 baris ranking yang sesuai dengan tabel sumber dan 67 halaman detail dengan jumlah skor yang konsisten. Tabel indikator pada ID 1, 2, 8, dan 67 dibandingkan langsung dengan sumber. Uji browser mencakup navigasi, grafik, tautan bukti, halaman login, ID yang tidak dikenal, serta pemeriksaan lebar layar 320–1920 piksel.

## Perbedaan yang disengaja

- Label **DATA** menunjukkan salinan yang diperbarui manual. Widget penyunting Lovable dan pelacakan kunjungan tidak dimuat.
- Label sumbu pada grafik 67 inovasi diberi jarak agar tidak bertumpuk. Setiap batang tetap memiliki keterangan. Kontras teks kuning dan keterangan grafik ditingkatkan. Di layar sentuh, ketuk bagian luar grafik untuk menutup keterangan.
- Seperti pada sumber, grafik batang ranking mewarnai kategori tertinggi hijau dan seluruh sisanya kuning, meskipun keterangan Insight juga menyebut warna merah. Tabel dan diagram donat membedakan ketiga kategori.
- Login dan panel admin memakai Supabase Auth proyek tujuan. Tampilan panel indikator mengikuti kode publik situs asal karena halamannya memerlukan akun. Pengelolaan inovasi, nilai, dan bukti adalah tambahan yang tidak ada di situs asal. Formulir pendaftaran tidak disediakan karena pendaftaran publik dimatikan, dan pesan hasil tampil di halaman sebagai pengganti notifikasi melayang.
