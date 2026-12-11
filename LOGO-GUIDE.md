# Panduan Logo Blok M Connect

Blok M Connect hanya memakai **dua logo** buatan Algifari. Tidak ada logo dua baris atau susunan lain.

1. **Logo horizontal** "Blok M Connect" satu baris, untuk header, sidebar, login, dan gambar share.
2. **Logo M** (huruf M oranye miring plus spark), untuk favicon, ikon aplikasi, dan tempat sempit.

Keduanya sudah dihaluskan path-nya dari SVG trace asli Algifari tanpa mengubah bentuknya. File asli tersimpan sebagai `logo-horizontal-original.svg` dan `logo-icon-original.svg` di `public/brand/`.

## Warna resmi

- Oranye identitas: `#F25C05`
- Hitam: `#111111`
- Putih: `#FFFFFF`
- Warna solid saja, tanpa gradasi, bayangan, outline, atau efek 3D.

## 1. Logo horizontal

Canvas **2000 x 600 px**, background transparan, ruang kosong sekitar 80 px di sisi kiri-kanan.

- `logo-horizontal-on-orange.svg` / `.png` - putih semua, untuk header dan sidebar oranye
- `logo-horizontal-light.svg` / `.png` - "Blok" dan "Connect" hitam `#111111`, M dan spark oranye, untuk background terang (login mode terang)
- `logo-horizontal-dark.svg` / `.png` - "Blok" dan "Connect" putih, M dan spark oranye, untuk background gelap (login mode gelap)
- `og-image.png` - logo horizontal putih di tengah background oranye, **1200 x 630 px**, untuk gambar share

## 2. Logo M

- `logo-icon.svg` / `.png` - M dan spark oranye, transparan, **1024 x 1024 px**, ruang kosong sekitar 120 px per sisi
- `app-icon.svg` / `.png` - M dan spark putih di atas background oranye `#F25C05`, **1024 x 1024 px**, ruang kosong sekitar 180 px per sisi
- Turunan app icon: `icon-512.png`, `icon-192.png`, `apple-touch-icon.png` (180), `favicon-32.png`, `favicon-16.png`

## Aturan pakai

- Jangan mengubah proporsi, jangan memutar, jangan memberi outline atau bayangan.
- Di atas oranye selalu pakai versi putih semua; M oranye di atas oranye akan hilang.
- Logo tidak bisa di-hold untuk dicopy di website (anti-copy aktif untuk logo dan media).
