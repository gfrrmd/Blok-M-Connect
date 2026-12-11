# Laporan Delivery Gate antislop: Blok M Connect

Mode: DURING (dijalankan selama pengerjaan, sesuai delegasi pemilik).
Skill: antislop v4.1.0 dari github.com/miqdadbadjuber/anti-slop, beserta antislop-ui, antislop-layoutmobile, antislop-copywriting, antislop-human, antislop-code.
Arah desain: DESIGN.md di root project, dial ENERGY 2 / RHYTHM 2 / MOTION 3.

## Bukti verifikasi

- `npm install` lulus, `npm run build` lulus (Next.js 15.5.29, 16 route, TypeScript bersih).
- Server produksi lokal dijalankan dan di-curl: `/`, `/explore`, `/people`, `/circles`, `/circles/kopi-sore`, `/spots`, `/spots/m-bloc-space`, `/events`, `/create`, `/profile`, `/profile/rani.makan`, `/notifications`, `/login`, `/onboarding`, `/auth/callback` semua HTTP 200, route ngawur HTTP 404 dengan halaman 404 rapi. Server uji dimatikan setelahnya.
- Grep em dash pada app, components, lib, README, DESIGN: tidak ada.
- Grep Lucide: tidak ada. Ikon hanya `@phosphor-icons/react` di 17 file.
- Foto contoh Unsplash diverifikasi hidup dengan curl HEAD, 12 dari 12 URL HTTP 200 sebelum dipakai.
- Kontras dihitung: ink di cream 16.41:1, muted di cream 6.47:1, putih di orange-deep 5.60:1, orange-deep di cream 5.26:1. Semua lolos WCAG AA untuk teks normal. Oranye terang hanya untuk ikon aktif dan elemen besar.

## Block 1: Hard Gate

- R-02 PASS: tidak ada em dash di copy UI, dibuktikan grep di atas.
- R-03 PASS: mobile-first, bottom nav dengan safe-area, konten diberi padding bawah, grid explore 2 kolom di HP, tidak ada lebar tetap yang memaksa overflow, tap target minimal 44px pada tombol, chip, nav, dan ikon.
- R-17 PASS: tidak ada statistik palsu yang menyamar. Angka contoh selalu berlabel contoh.
- R-18 PASS: tidak ada testimoni. Akun contoh berlabel "(contoh)" dan "akun contoh".
- R-23 PASS: logo adalah mark M lengkung buatan sendiri sesuai arahan pemilik, logo contoh lama tidak dipakai. Avatar memakai inisial, bukan foto orang karangan.
- R-24 PASS: semua item navigasi menuju route yang ada dan terverifikasi HTTP 200.
- R-25 PASS: kontras terhitung di atas, semua teks normal minimal 4.5:1.
- R-26 PASS: setiap tombol punya perilaku nyata, like, save, komentar, share, follow, join circle, RSVP, filter, pencarian, tab, edit profil, onboarding, login, logout, dan tandai notifikasi dibaca semuanya mengubah state atau menavigasi. Tidak ada tombol mati.
- R-27 PASS: state loading berupa skeleton seukuran kartu asli, state kosong di feed, explore, people, circles, spot, event, profil, saved, dan notifikasi, state error pada banner Supabase dengan tombol coba lagi serta validasi form dengan pesan jelas.
- R-28 PASS: tidak ada FAQ template.
- R-32 PASS: semua kontrol adalah button atau link asli, fokus terlihat dengan outline oranye tua, dialog tidak dipakai sehingga tidak ada jebakan fokus.
- R-33 PASS: semua fitur ditulis langsung di source, tidak ada script patching CSS.
- R-34 PASS: satu tema terang sesuai identitas oranye dan cream, tidak ada toggle setengah jadi.
- R-35 PASS: build lulus dan click-through route dibuktikan curl di atas. Interaksi klien diverifikasi lewat kode state di lib/store.tsx karena tidak ada browser interaktif di lingkungan build ini, dan itu dinyatakan jujur di sini.
- R-36 PASS: tidak ada klaim keamanan, performa, atau jumlah pengguna karangan. Batasan MVP ditulis terbuka di README.
- R-37 PASS: arah desain ada di DESIGN.md sebelum UI dibangun, lengkap dengan Design Read dan dial.
- R-38 PASS: data demo berlabel "Data contoh", "Event contoh", "Circle contoh", dan banner mode demo selalu tampil saat data contoh dipakai.
- R-39 PASS: label form terlihat, aria-label pada tombol ikon, aria-pressed pada toggle, alt pada semua gambar, landmark header, nav, main, footer, lang id, judul unik, zoom tidak diblokir, gerak menghormati prefers-reduced-motion.
- R-40 PASS: gambar memakai next/image dengan width, height, dan sizes, aspect-ratio tetap, tidak ada script pihak ketiga yang memblokir render, tidak ada skor performa karangan.

## Block 2: Purpose-Gate

- R-01 PASS: oranye solid adalah identitas permintaan pemilik dan suasana kuliner malam Blok M, bukan gradasi ungu bawaan AI. Satu radial lembut oranye di latar hanya memberi kehangatan, alasannya tertulis di DESIGN.md.
- R-04 PASS: ikon hanya Phosphor sesuai permintaan pemilik, regular untuk inactive dan fill atau duotone untuk active, semua relevan dengan fungsinya.
- R-06 PASS: Plus Jakarta Sans dipilih karena identitas Jakarta dan keterbacaan HP, Fraunces untuk judul editorial rasa papan nama dan poster konser. Alasan tertulis di DESIGN.md.
- R-07 PASS: tidak ada latar grid atau pola blueprint.
- R-08 PASS: tidak ada panah dekoratif di tombol.
- R-09 PASS: badge hanya untuk status nyata seperti "Data contoh", "Sesuai minatmu", dan kategori postingan.
- R-10 PASS: blur hanya pada header mobile yang sticky, satu elemen, untuk keterbacaan saat scroll.
- R-12 PASS: bayangan hanya pada bottom nav dan tombol posting melayang sebagai penanda elevasi.
- R-13 PASS: tidak ada glow. Cincin like adalah umpan balik interaksi sesaat, bukan dekorasi.
- R-14 PASS: kartu feed, spot, event, orang, dan circle punya komposisi berbeda sesuai isi, bukan kartu fitur seragam.
- R-19 PASS: animasi satu sistem, kurva dan durasi konsisten, tujuan tiap gerak tertulis di DESIGN.md bagian sistem motion profesional.
- R-22 PASS: tidak ada ilustrasi generik. Visualnya foto tempat dan makanan yang relevan.

## Block 3: Liveliness

- PASS: dial ENERGY 2 / RHYTHM 2 / MOTION 3 dinyatakan di DESIGN.md dan dipegang di seluruh aplikasi.
- PASS: satu titik fokus per layar, feed untuk home, grid untuk explore, orang untuk people, circle untuk circles.
- PASS: motif lengkung M diulang hemat pada logo, favicon, penanda Lagi rame, dan state kosong, sehingga identitas dikenali walau nama ditutup.
- PASS: aksen oranye dipakai disiplin untuk status aktif dan aksi utama, bukan di semua elemen.
- PASS: copy spesifik Blok M, Melawai, M Bloc, Taman Literasi, bukan bahasa SaaS generik.

## Block 4: Craftsmanship dan Quality Locks

- C-1 PASS: alasan tiap keputusan besar tertulis di DESIGN.md (R-31).
- C-2 PASS: semua elemen interaktif berfungsi, lihat R-26.
- C-3 PASS: setiap halaman melayani kebutuhan komunitas nyata, feed, explore, people, circles, spot, event, profil, notifikasi, onboarding. Tidak ada section pengisi template.
- C-4 PASS: state kosong, loading, error, mobile, desktop, dan keyboard ditangani.
- C-5 PASS: tidak ada bukti karangan, data contoh berlabel.
- R-05 PASS: bukan layout hero plus kartu template, ini aplikasi dengan pola feed yang memang diminta pemilik secara fungsi.
- R-11 PASS: radius bervariasi, kartu 24px, tombol 14px, chip penuh hanya untuk filter dan status.
- R-15 PASS: CTA spesifik, "Ikut event ini", "Join circle", "Posting sekarang", "Kirim magic link", "Isi minatku".
- R-16 PASS: tidak ada buzzword AI, seamless, revolutionary, dan sejenisnya di copy.
- R-20 PASS: identitas oranye, cream, ink, tipografi Jakarta plus Fraunces, motif lengkung M.
- R-21 PASS: tema terang dipilih karena identitas kuliner dan keterbacaan siang hari, bukan bawaan gelap teknologi.
- R-29 PASS: palette dibatasi oranye, cream, ink, dengan peach sebagai turunan oranye.
- R-30 PASS: fungsi feed familiar seperti diminta pemilik, tetapi visual, warna, tipografi, kartu editorial, circles, dan spot membuatnya bukan clone Instagram.
- R-31 PASS: alasan satu baris per keputusan besar ada di DESIGN.md.

## Kesimpulan

PASS. Tidak ada item FAIL yang tersisa. Batasan yang masih terbuka adalah batasan produk, bukan kegagalan desain: follow, join circle, onboarding, dan notifikasi UI masih state lokal berlabel contoh, tabel Supabase-nya sudah siap disambungkan. Itu dinyatakan terbuka di README supaya pemilik bisa deploy dengan mata terbuka.

## Laporan scoped: admin, moderasi, Cloudinary, story 24 jam (2026-12-11)

Edit lanjutan mode DURING: panel admin dan moderasi, report dari user, media Cloudinary signed upload, story 24 jam dengan cron pembersihan. Blok yang tidak disentuh edit ini tetap seperti laporan penuh di atas.

Bukti verifikasi edit ini:

- `npm run build` lulus, 21 route termasuk `/admin`, `/story/create`, `/api/cloudinary/sign`, `/api/cloudinary/delete`, `/api/cron/cleanup-stories`, TypeScript bersih.
- Server produksi lokal di-curl: `/`, `/admin`, `/story/create`, `/explore`, `/people`, `/circles`, `/spots`, `/events`, `/create`, `/profile`, `/notifications`, `/login`, `/onboarding` semua HTTP 200, route ngawur HTTP 404.
- `/api/cron/cleanup-stories` tanpa secret menolak dengan HTTP 401. `/api/cloudinary/sign` tanpa env Cloudinary menjawab 503 dengan pesan jelas, bukan error mentah. Server uji dimatikan setelahnya.
- Grep em dash pada app, components, lib, README, SETUP-MUDAH, DESIGN, supabase, .env.example, vercel.json: tidak ada.
- Grep Lucide: tidak ada. Ikon hanya Phosphor di 21 file.
- Scan secret: tidak ada nilai secret terisi di file mana pun, .env.example kosong, .gitignore mengecualikan node_modules, .next, .env dan .env*.local kecuali .env.example. Tidak ada file binary besar di luar node_modules dan .next.
- Interaksi klien diverifikasi lewat kode state di lib/store.tsx karena tidak ada browser interaktif di lingkungan build ini, dinyatakan jujur seperti laporan sebelumnya.

Aturan yang disentuh edit ini:

- R-02 PASS: copy baru tanpa em dash, dibuktikan grep di atas.
- R-03 PASS: panel admin memakai kartu yang menumpuk di HP, tab bisa digeser horizontal, tap target minimal 44px, story viewer layar penuh dengan safe-area.
- R-17 dan R-38 PASS: angka ringkasan admin dihitung dari data yang sedang tampil, data contoh tetap berlabel contoh, laporan dan log contoh berlabel.
- R-24 dan R-26 PASS: menu Admin hanya muncul untuk admin dan menuju route nyata, semua tombol moderasi mengubah state atau menulis ke Supabase, aksi destruktif minta konfirmasi, tidak ada tombol mati.
- R-25 PASS: teks status memakai warna yang sudah terhitung kontrasnya, pill hijau lembut dengan teks hijau tua, pill oranye muda dengan teks oranye tua.
- R-27 PASS: antrean laporan, komentar, story, dan log punya state kosong, panel admin punya skeleton saat memuat, form report dan upload punya state error dan sukses.
- R-32 dan R-39 PASS: modal report dan viewer story bisa ditutup dengan Escape, viewer mendukung panah kiri dan kanan, label form terlihat, aria-label pada tombol ikon, radio alasan memakai input asli.
- R-35 PASS: build dan curl dibuktikan di atas.
- R-36 PASS: batas live vs demo dinyatakan terbuka di README dan SETUP-MUDAH, termasuk cron story dan kebutuhan Cloudinary.
- R-19 PASS: animasi baru mengikuti sistem motion yang sama, tab dan modal 240 sampai 280ms, progress story fungsional, prefers-reduced-motion dihormati.
- R-04 PASS: ikon baru semuanya Phosphor dan relevan, Flag untuk report, ShieldCheck untuk admin, ClockCountdown untuk story.
- R-15 dan R-16 PASS: CTA spesifik, "Sembunyikan konten", "Batasi akun", "Tayangkan story 24 jam", tanpa buzzword.
- C-2 PASS: report masuk antrean admin, aksi moderasi mengubah tampilan publik, user dibatasi tidak bisa posting dan komentar, story kedaluwarsa hilang dari tampilan.
- C-4 PASS: state kosong, loading, error, mobile, desktop, dan keyboard ditangani pada permukaan baru.

Kesimpulan scoped: PASS, tidak ada FAIL yang dibiarkan. Batasan produk yang terbuka: moderasi manual tanpa kata terlarang otomatis, belum ada blokir antar-user, onboarding dan notifikasi UI masih lokal berlabel contoh.

## Redesign clean (Delivery Gate scoped, 2026-12-11)

Koreksi user atas versi live: terlalu oranye, tidak clean, UI kegedean, story oval, teks terpotong, kebanyakan copywriting.

- Putih dominan di mode terang, hitam netral di mode gelap. Oranye hanya identitas: logo M dan spark, ring story, CTA, state aktif, badge.
- Feed kolom tunggal maks 540px, postingan hairline tanpa kartu besar, story bulat 64px aspect 1/1, bottom nav bar rata, chip netral 34px, Explore grid 3 kolom rapat overlay label kecil, Notifikasi daftar baris ringkas.
- Copy dipangkas: label pendek, banner demo satu baris, label Contoh kecil, tanpa paragraf pengantar.
- Logo resmi user dua varian: lengkap dua baris (login, sidebar) dan icon M plus spark (favicon, PWA, tempat sempit). Adaptif terang/gelap, toggle Sun/Moon tersimpan di localStorage, default ikut sistem.
- Anti-seleksi dan anti-copy media/logo, form tetap normal.
- Spot Blok M Plaza ditambahkan ke data demo, seed schema, dan upgrade.
- Crop foto beneran via canvas: postingan 1:1, 3:4, 4:3, 16:9 dengan rasio tersimpan (kolom aspect_ratio) dan feed menampilkan rasio asli; story terkunci 9:16; avatar 1:1. Geser, zoom slider, pinch.
- Bukti: build Next.js lulus, screenshot mobile terang/gelap, desktop, Explore, Notifikasi, login di workspace, overflow horizontal 0 di semua screenshot, route utama HTTP 200.
- Tanpa em dash di copy UI, ikon hanya Phosphor, tanpa chat/DM.

## Revisi logo, tema di profil, desain lembut (2026-12-11)

Feedback user atas screenshot redesign: logo satu baris beda dari aslinya dan nabrak Connect, foto Explore terlalu kotak, tema maunya di profil, desain jangan kaku, dan nama pengirim jangan terpisah dari foto.

- Logo kembali dua baris setia aslinya di semua tempat, header HP versi ringkas. Blok dan Connect ikut tema, M dan spark oranye, jarak lega, tidak ada yang bertumpuk.
- Toggle tema pindah dari header dan sidebar ke profil sendiri, pilihan Terang/Gelap dengan ikon Phosphor Sun/Moon, tersimpan, default ikut sistem.
- Bahasa visual dilembutkan: radius media 18px, kartu dan panel 20 sampai 24px, tombol dan chip pill, input 16px, Explore radius 16px, bottom nav sudut atas melengkung, heading tidak terlalu berat.
- Tiap postingan satu kotak kartu lembut membungkus header pengirim, foto, aksi, caption, dan komentar.
- Fitur lama dipertahankan: crop rasio, story 9:16, anti-copy, Blok M Plaza, admin/report, copy pendek, tanpa em dash.
