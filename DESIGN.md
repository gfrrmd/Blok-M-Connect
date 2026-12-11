# Blok M Connect: arah desain

Design Read: aplikasi komunitas lokal mobile-first untuk anak nongkrong, warga, dan pelaku usaha Blok M, dengan bahasa visual aplikasi sosial modern yang clean dan netral, dial ENERGY 1 / RHYTHM 1 / MOTION 2.

Dial: ENERGY 1 / RHYTHM 1 / MOTION 2

- ENERGY 1 karena ini aplikasi harian: konten dan foto yang bicara, bukan dekorasi antarmuka.
- RHYTHM 1 karena feed, story, dan daftar memakai pola aplikasi sosial yang familiar dan konsisten di semua halaman.
- MOTION 2 karena pemilik meminta animasi yang terasa, tetapi halus dan cepat: 150 sampai 250ms, tanpa gerakan pamer.

## Koreksi pemilik (2026-12-11)

Versi pertama dinilai pemilik terlalu oranye dan tidak clean setelah dilihat live: latar cream dan tint oranye di mana-mana, kartu besar berborder, tipografi terlalu besar, avatar story oval, teks terpotong di HP. Arah dikoreksi total: putih dan netral yang dominan, oranye hanya aksen sekitar 10 persen. Dokumen ini adalah arah yang berlaku sekarang, menggantikan arah cream dan oranye dominan sebelumnya.

## Palette

| Token | Nilai | Pakai |
| --- | --- | --- |
| bg dan surface | `#FFFFFF` | latar dan permukaan utama |
| surface-soft | `#FAFAFA` | bidang pendukung sangat tipis, hover, input pencarian |
| ink | `#111111` | teks utama |
| muted | `#6B7280` | teks sekunder |
| faint | `#9CA3AF` | teks tersier dan ikon pasif |
| accent | `#111111` terang / `#F5F5F5` gelap | aksen hitam putih: logo, CTA utama, status aktif, badge |
| accent-strong | `#111111` terang / `#F5F5F5` gelap | teks aksen kecil agar kontras aman |
| accent-soft | `#F5F5F5` terang / `#262626` gelap | bidang aksen abu sangat terbatas, misalnya nav aktif dan pilihan report terpilih |
| line | `#E7E7E7` | garis hairline pemisah |

Aturan hitam putih: UI hanya hitam, putih, dan abu netral; header ikut tema (putih di terang, hitam di gelap). Pengecualian di dalam web hanya ring story belum dilihat `#F25C05`, foto konten, dan logo Google resmi. Identitas oranye tetap hidup di luar aplikasi: favicon, app icon/PWA, OG/preview, serta theme/background manifest `#F25C05`. Chip aktif memakai hitam. Avatar inisial memakai abu netral.

## Tipografi

Satu keluarga huruf: Plus Jakarta Sans untuk semua teks. Judul halaman 22px, judul section 16 sampai 17px, body dan caption 14px, meta 12px, label navigasi bawah 10.5px. Tidak ada serif editorial dan tidak ada judul raksasa, karena ini aplikasi, bukan landing page.

## Komposisi

- Feed satu kolom maksimal 540px di tengah. Tiap postingan satu kotak kartu lembut radius 24px yang membungkus header pengirim, foto radius 18px, aksi, dan caption, dengan padding rapi dan shadow sangat lembut. Nama pengirim tidak pernah terpisah dari fotonya.
- Story strip tanpa judul besar: avatar bulat 64px aspect ratio 1/1 object-cover, ring hitam/putih mengikuti tema 2.5px untuk belum dilihat, ring abu untuk sudah dilihat, label 11.5px satu baris ellipsis.
- Header HP putih sticky dengan logo lengkap dua baris versi ringkas dan ikon kanan, tanpa toggle tema. Pengaturan tema ada di profil sendiri sebagai pilihan Terang/Gelap. Navigasi bawah sudut atas melengkung lembut, ikon dan label kecil, aktif oranye.
- Banner onboarding dan demo adalah baris netral kecil dengan CTA teks hitam/putih mengikuti tema, bukan bidang berwarna besar.
- Semua halaman memakai bahasa yang sama dan tidak kaku: putih, hairline halus, radius besar 16 sampai 24px, tombol dan chip pill, input radius 16px, foto Explore radius 16px dengan gap kecil, shadow sangat lembut. Tombol utama oranye solid, tombol sekunder putih border abu.
- Tidak ada overflow horizontal di HP: label panjang di-ellipsis atau dibatasi dua baris, baris story dan chip bisa digeser menyamping di dalam wadahnya.

## Motif identitas

Motifnya tetap lengkung huruf M pada logo, elemen hitam putih yang selalu terlihat. Identitas dikenali dari logo, ring story, dan aksen aktif, bukan dari membanjiri layar dengan warna.

## Alasan keputusan besar (R-31)

- Putih dan netral dominan karena pemilik menilai versi cream terlalu oranye dan tidak clean; foto pengguna harus jadi warna utama feed.
- Oranye dibatasi aksen agar status aktif dan CTA langsung terbaca tanpa berisik.
- Postingan dalam satu kartu lembut karena pemilik meminta nama pengirim tidak terpisah dari foto; kartu radius besar dan shadow tipis menjaga rasa friendly tanpa terasa berat.
- Satu keluarga huruf dan skala kecil karena aplikasi dipakai berulang tiap hari di HP, bukan dibaca sekali seperti poster.
- Bottom nav rata dengan garis atas karena pill melayang besar memakan ruang dan terasa seperti template.
- Ikon hanya Phosphor karena pemilik memintanya dan satu keluarga ikon membuat bahasa visual konsisten.
- Data contoh selalu diberi label netral kecil karena kepercayaan lebih penting daripada terlihat ramai.

## Aturan gerak

- Transisi halaman: isi naik 8px dan memudar masuk dalam 220ms.
- Feed: postingan masuk berurutan dengan jeda 40ms, durasi 250ms.
- Like: ikon membesar sesaat dan cincin hitam/putih mekar satu kali.
- Navigasi bawah: warna aktif berpindah, tanpa pill geser. Tab profil: garis bawah hitam/putih bergeser.
- Explore: grid berubah halus saat filter berganti, hover gambar skala 1.03.
- Skeleton abu netral dengan ukuran sama seperti konten asli.
- Kurva utama `cubic-bezier(0.22, 1, 0.36, 1)`, durasi UI 150 sampai 250ms.
- Semua gerak non-esensial dimatikan pada `prefers-reduced-motion: reduce`.

## Admin, moderasi, dan story

- Panel admin memakai kartu putih hairline dan angka hitam besar, bukan angka berwarna. Di HP kartu bertumpuk, di desktop dua kolom.
- Status konten memakai pill netral: hijau lembut untuk tampil, merah lembut untuk dibatasi, abu untuk sisanya.
- Story viewer layar penuh tetap gelap karena foto yang jadi fokus, progress bar tipis, tap kanan dan kiri, tahan untuk jeda.
- Aksi destruktif selalu minta konfirmasi, pilihan pertama menyembunyikan karena bisa dibatalkan.

## Logo resmi dan mode gelap

Logo resmi dari pemilik: kata Blok bold, huruf M miring bold hitam di terang dan putih di gelap dengan tiga garis spark sewarna di kanan atas M, kata Connect di bawahnya. File asli tersimpan di `public/brand/logo-original.png` sebagai referensi aset. Di aplikasi logo digambar ulang sebagai vektor teks dan SVG transparan: Blok dan Connect mengikuti warna teks tema (hitam di mode terang, putih di mode gelap), M dan spark selalu oranye identitas. Semua tempat memakai logo lengkap dua baris seperti aslinya, termasuk header HP versi ringkas, sidebar, dan login; tidak ada versi satu baris yang menabrak kata Connect. Favicon memakai mark M oranye dengan spark di atas hitam.

Mode gelap adalah pasangan penuh mode terang: latar hitam netral `#0A0A0A`, permukaan `#111111`, garis `#262626`, teks `#F5F5F5`, aksen tetap hitam putih mengikuti tema. Pilihan tema Terang/Gelap ada di halaman Pengaturan dari profil sendiri, tersimpan di localStorage, default mengikuti preferensi sistem. Kedua mode wajib clean dan lolos kontras AA.

Sistem logo dua varian: logo lengkap dua baris (Blok M di atas, Connect di bawah) untuk login, sidebar, dan tempat yang muat, tersimpan sebagai `public/brand/logo-full.svg`; logo icon hasil crop huruf M oranye plus spark saja untuk favicon, ikon PWA, avatar brand, dan tempat sempit, tersimpan sebagai `public/brand/logo-icon.svg` dan dipakai di `app/icon.svg` serta manifest. Keduanya adaptif terang dan gelap: teks Blok dan Connect mengikuti tema, M dan spark selalu oranye, dan keduanya dilindungi aturan anti-copy media.

## Layout ala Instagram

Pola Instagram jadi acuan layout mobile: konten memenuhi lebar layar, tanpa ruang kosong besar di kanan kiri dan tanpa section pengantar sebelum feed. Home langsung story strip lalu postingan; kotak postingan nyaris tepi ke tepi dengan nama pengirim di dalam kotak yang sama dengan foto. Explore: search rapat, chip kategori, shortcut Spot/Circles/People/Event, lalu grid foto 3 kolom tepi ke tepi gap 3px sudut melengkung kecil. Profil: username dan ikon pengaturan di baris atas, avatar dan statistik sejajar tanpa kotak, tombol Edit profil dan Bagikan profil dua kolom, tab ikon dengan garis bawah aktif, grid foto tepi ke tepi. Pengaturan adalah daftar baris ikon, label, dan chevron ala Instagram, termasuk tema, Saved, Admin, dan Keluar. Header logo hanya di Home, bottom nav ikon saja, badge Demo kecil menggantikan banner demo. Desktop memakai sidebar ringkas dan kolom feed tengah sekitar 540px seperti Instagram web.
