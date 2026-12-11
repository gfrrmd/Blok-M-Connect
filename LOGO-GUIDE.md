# Panduan Logo Blok M Connect

Blok M Connect hanya memakai **dua logo** buatan Algifari. Tidak ada logo dua baris atau susunan lain.

1. **Logo horizontal** "Blok M Connect" satu baris, untuk header, sidebar, login, dan gambar share.
2. **Logo M** (huruf M miring plus spark, hitam di terang dan putih di gelap), untuk favicon, ikon aplikasi, dan tempat sempit.

Keduanya sudah dihaluskan path-nya dari SVG trace asli Algifari tanpa mengubah bentuknya. File asli tersimpan sebagai `logo-horizontal-original.svg` dan `logo-icon-original.svg` di `public/brand/`.

## Warna resmi

- Identitas di dalam web hitam putih: hitam `#111111` di tema terang, putih `#FFFFFF` di tema gelap. Di luar aplikasi identitas oranye `#F25C05` tetap dipakai untuk favicon, app icon/PWA, OG/preview, dan manifest. Ring story belum dilihat juga oranye `#F25C05`; story yang sudah dilihat abu.
- Hitam: `#111111`
- Putih: `#FFFFFF`
- Warna solid saja, tanpa gradasi, bayangan, outline, atau efek 3D.

## 1. Logo horizontal

Canvas **2000 x 600 px**, background transparan, ruang kosong sekitar 80 px di sisi kiri-kanan.

- `logo-horizontal-on-orange.svg` / `.png` - putih semua, arsip lama, tidak dipakai lagi karena header ikut tema
- `logo-horizontal-light.svg` / `.png` - "Blok" dan "Connect" hitam `#111111`, M dan spark hitam, untuk background terang (login mode terang)
- `logo-horizontal-dark.svg` / `.png` - "Blok" dan "Connect" putih, M dan spark putih, untuk background gelap (login mode gelap)
- `og-image.svg` / `.png` - logo horizontal putih di tengah background oranye `#F25C05`, **1200 x 630 px**, untuk gambar share

## 2. Logo M

- `logo-icon.svg` / `.png` - M dan spark hitam, transparan (di tema gelap ditampilkan putih), **1024 x 1024 px**, ruang kosong sekitar 120 px per sisi
- `app-icon.svg` / `.png` - M dan spark putih di atas background oranye `#F25C05`, **1024 x 1024 px**, ruang kosong sekitar 180 px per sisi; dipakai favicon, Apple touch icon, dan ikon PWA/manifest
- Turunan app icon: `icon-512.png`, `icon-192.png`, `apple-touch-icon.png` (180), `favicon-32.png`, `favicon-16.png`

## Aturan pakai

- Jangan mengubah proporsi, jangan memutar, jangan memberi outline atau bayangan.
- Header ikut tema: logo hitam di atas putih, logo putih di atas hitam.
- Logo tidak bisa di-hold untuk dicopy di website (anti-copy aktif untuk logo dan media).
