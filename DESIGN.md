# Blok M Connect: arah desain

Design Read: aplikasi komunitas lokal mobile-first untuk anak nongkrong, warga, dan pelaku usaha Blok M, dengan bahasa visual editorial hangat khas kawasan transit dan kuliner Jakarta Selatan, dial ENERGY 2 / RHYTHM 2 / MOTION 3.

Dial: ENERGY 2 / RHYTHM 2 / MOTION 3

- ENERGY 2 karena ini aplikasi harian yang harus cepat dipahami, bukan landing page pamer efek.
- RHYTHM 2 karena feed perlu pola yang familiar, tetapi halaman spot dan event boleh punya komposisi editorial yang berbeda.
- MOTION 3 karena pemilik produk secara eksplisit meminta animasi yang benar-benar terasa; gerak dipakai untuk menjelaskan perpindahan halaman, status like, tab, dan urutan konten.

## Palette

| Token | Nilai | Pakai |
| --- | --- | --- |
| cream | `#FFF7EA` | latar utama, terasa seperti kertas menu warung dan signage lama |
| paper | `#FFFDF8` | permukaan kartu |
| ink | `#26160D` | teks utama |
| muted | `#6E5546` | teks sekunder |
| orange | `#E85D04` | identitas, status aktif, aksen |
| orange-deep | `#B93E02` | tombol utama agar teks putih lolos kontras |
| peach | `#FFE3C2` | bidang pendukung dan chip terpilih |
| line | `#EAD9C4` | garis pemisah |

Palette dibatasi oranye, cream, dan ink. Peach hanya turunan oranye untuk bidang lembut, bukan warna identitas kedua.

## Tipografi

- Plus Jakarta Sans untuk UI dan isi: namanya memang Jakarta, bentuknya ramah, dan tetap terbaca pada ukuran kecil di HP.
- Fraunces untuk judul editorial tertentu: serif hangatnya memberi rasa papan nama, menu, dan poster gigs, sehingga aplikasi tidak terasa seperti clone aplikasi sosial generik.
- Huruf kapital lebar tidak dipakai sebagai dekorasi. Label kecil memakai kalimat biasa agar mudah dibaca.

## Motif identitas

Motifnya adalah lengkung huruf M yang menyerupai atap terminal, lengkung jembatan penyeberangan, dan pintu masuk kawasan. Mark dibuat sendiri sebagai SVG sederhana satu warna oranye. Motif lengkung diulang hemat pada logo, penanda "Lagi rame", dan lengkung atas kartu event. Pengulangan ini membuat identitas tetap dikenali walau nama produk ditutup.

## Alasan keputusan besar (R-31)

- Oranye solid dipakai karena pemilik meminta warna dominan oranye dan warna ini cocok dengan suasana kuliner malam Blok M.
- Background cream dipakai agar foto makanan dan jalanan terasa hangat, bukan steril seperti aplikasi kantor.
- Bottom nav di HP dipakai karena target pengguna terbiasa memakai aplikasi sosial dengan satu tangan.
- Sidebar di desktop dipakai karena ruang horizontal cukup untuk label lengkap tanpa mengorbankan feed.
- Kartu postingan dibuat seperti kartu pos editorial dengan caption dan tag spot yang jelas, supaya fungsi mirip Instagram tetapi identitasnya tidak meniru Instagram.
- Radius bervariasi: kartu besar 24px, tombol 14px, chip penuh hanya untuk filter dan status, agar tidak semua elemen menjadi pill.
- Bayangan dipakai tipis hanya pada elemen melayang seperti bottom nav dan tombol posting, karena hierarki utama dibangun dengan garis dan bidang warna.
- Ikon hanya Phosphor karena pemilik memintanya dan satu keluarga ikon membuat bahasa visual konsisten.
- Animasi memakai pegas pendek dan stagger karena gerak harus terasa hidup tanpa membuat pengguna menunggu.
- Data contoh selalu diberi label "Data contoh" karena kepercayaan lebih penting daripada terlihat ramai.

## Aturan gerak

- Transisi halaman: isi naik 14px dan memudar masuk dalam 320ms.
- Feed: kartu masuk berurutan dengan jeda 55ms.
- Like: ikon membesar sesaat dan cincin oranye mekar satu kali, tidak berputar terus.
- Navigasi: indikator aktif bergeser mengikuti rute.
- Explore: grid muncul dengan skala 0.97 ke 1 saat filter berubah.
- Tab profil: garis bawah dan panel bergeser mengikuti pilihan.
- Skeleton: denyut lembut saat data dimuat, berhenti saat konten siap.
- Semua gerak non-esensial dimatikan pada `prefers-reduced-motion: reduce`.

## Sistem motion profesional

Satu sistem gerak untuk seluruh aplikasi, bukan animasi tempelan per halaman:

- Kurva utama: `cubic-bezier(0.22, 1, 0.36, 1)` untuk masuk dan berpindah. Keluar memakai durasi lebih pendek dari masuk.
- Durasi UI: 150ms untuk hover dan tekan, 240 sampai 320ms untuk transisi halaman, tab, dan panel, maksimal 450ms untuk kartu feed yang masuk berurutan.
- Pegas hanya untuk indikator navigasi, tab, dan micro-interaction like atau follow, dengan stiffness 380 sampai 420 dan damping 30 sampai 34 supaya terasa fisik tanpa memantul berlebihan.
- Stagger dibatasi: jeda 35 sampai 60ms antar item dan hanya untuk item awal yang terlihat, supaya pengguna tidak menunggu konten.
- Layout animation dipakai pada indikator nav, tab profil, dan grid Explore saat filter berubah, karena geraknya menjelaskan perubahan posisi.
- Skeleton memakai ukuran yang sama dengan kartu asli dan aspect-ratio tetap, jadi konten tidak menggeser layout saat selesai dimuat.
- Tidak ada animasi loop dekoratif. Satu-satunya denyut adalah skeleton loading, dan itu berhenti saat data siap.
- `prefers-reduced-motion: reduce` mematikan gerak non-esensial di seluruh aplikasi.

## Admin, moderasi, dan story

- Panel admin memakai kartu, bukan tabel lebar, karena admin komunitas sering moderasi dari HP. Di desktop kartu tersusun dua kolom, ringkasan enam angka nyata dari data yang sedang tampil, bukan statistik karangan.
- Aksi destruktif selalu minta konfirmasi dan pilihan pertama yang ditawarkan adalah menyembunyikan, karena bisa dibatalkan. Hapus permanen adalah pilihan sadar berikutnya.
- Status konten memakai pill kecil berwarna turunan palette yang sama: hijau lembut untuk tampil, oranye muda untuk disembunyikan atau dibatasi. Warna status tidak menambah identitas baru.
- Story memakai ring lengkung oranye yang sama dengan motif M untuk belum dilihat, dan ring abu hangat untuk sudah dilihat. Viewer layar penuh memakai progress bar tipis, tap kanan dan kiri, tahan untuk jeda, dan tombol yang tetap terbaca di atas foto.
- Animasi panel admin dan story mengikuti sistem motion yang sama: transisi tab 240ms, modal naik 280ms, viewer story membesar halus 280ms, semua berhenti pada prefers-reduced-motion.
- Media disimpan di Cloudinary dan ditampilkan dengan transformasi otomatis, supaya foto tetap tajam tanpa membebani storage Supabase dan bandwidth HP pengguna.
