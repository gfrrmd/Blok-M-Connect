# Blok M Connect

People, places, and moments in Blok M.

Website komunitas Blok M dengan konsep all-in-one mirip Instagram: feed, explore, story 24 jam, posting, profil, spot, event, notifikasi, dan panel admin untuk moderasi. Sengaja **tanpa chat dan tanpa DM**, karena ketemunya langsung di Blok M saja.

Stack: Next.js App Router + TypeScript, animasi Framer Motion, ikon Phosphor Icons, database dan auth Supabase, media Cloudinary, deploy Vercel.

Panduan setup untuk orang awam ada di `SETUP-MUDAH.md`. Baca itu dulu kalau ini pertama kali deploy.

## Coba dulu tanpa setup apa pun (mode demo)

Kalau env Supabase kosong, aplikasi jalan penuh dengan **data contoh yang berlabel jelas**. Like, save, komentar, follow, RSVP, edit profil, dan buat postingan berfungsi dan tersimpan lokal di browser (localStorage). Ini buat preview tampilan dan interaksi sebelum kamu setup backend.

```bash
npm install
npm run dev
```

Buka http://localhost:3000

## Setup Supabase (sekali saja)

1. Buat project baru di https://supabase.com, pilih region terdekat (Singapore).
2. Buka **SQL Editor**, paste seluruh isi `supabase/schema.sql`, lalu Run. Ini membuat tabel `profiles` (termasuk role admin dan status akun), `posts`, `likes`, `comments`, `saves`, `follows`, `spots`, `events`, `event_rsvps`, `notifications`, `circles`, `circle_members`, `post_mentions`, `reports`, `moderation_actions`, `stories`, `story_views`, `story_likes`, index, Row Level Security, trigger profil otomatis saat signup, trigger notifikasi, trigger pelindung role dan status moderasi, bucket storage `avatars` dan `post-media` sebagai fallback, seed 7 spot asli Blok M (tanpa circle/event contoh). Pengguna lama yang sudah menjalankan schema versi sebelumnya cukup menjalankan `supabase/upgrade-admin.sql` sekali, dan `supabase/upgrade-cleanup-example.sql` untuk menghapus circle/event contoh lama.
3. Buka **Project Settings > API**. Salin **Project URL** dan **anon public key**.
4. Buat file `.env.local` dari `.env.example`, isi dua nilai itu:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=isi_anon_key_kamu
```

5. Di **Authentication > URL Configuration**, isi:
   - Site URL: `http://localhost:3000` untuk lokal, nanti ganti domain Vercel kamu.
   - Redirect URLs: tambahkan `http://localhost:3000/auth/callback` dan `https://domain-kamu.vercel.app/auth/callback`.
6. Login hanya memakai akun Google, tanpa login ketik email. Aktifkan **Authentication > Providers > Google** di Supabase, salin Callback URL dari halaman provider itu, buat OAuth client ID tipe Web application di Google Cloud Console dengan Authorized redirect URI berisi Callback URL tersebut, lalu tempel Client ID dan Client Secret-nya ke Supabase dan simpan. Panduan klik demi klik untuk awam ada di `SETUP-MUDAH.md` langkah 9.

Catatan keamanan: anon key memang boleh ada di frontend karena dilindungi Row Level Security. Jangan pernah menaruh `service_role` key di env frontend atau di repo.

Setelah login pertama kali, jadikan dirimu admin dengan satu perintah di SQL Editor (ganti username-nya):

```sql
update public.profiles set role = 'admin' where username = 'username_kamu';
```

## Setup Cloudinary (media dan story)

Media postingan, story, dan avatar disimpan di Cloudinary supaya storage Supabase tidak penuh. Supabase hanya menyimpan URL dan `cloudinary_public_id`. Bucket Supabase lama tetap ada sebagai fallback upload foto postingan bila Cloudinary belum tersambung, tapi tidak perlu dipakai untuk media besar. Story wajib Cloudinary.

1. Daftar di https://cloudinary.com, buka Dashboard, salin **Cloud name**, **API Key**, dan **API Secret**.
2. Di Vercel **Settings > Environment Variables**, isi `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, dan `CLOUDINARY_API_SECRET`. Dua yang terakhir rahasia, hanya di Vercel, jangan pernah diberi awalan `NEXT_PUBLIC`.
3. Redeploy. Upload memakai signed upload: route server `/api/cloudinary/sign` hanya memberi signature ke user login yang aktif, browser upload langsung ke Cloudinary sehingga tidak kena batas body Vercel. Folder: `blok-m-connect/posts`, `blok-m-connect/stories`, `blok-m-connect/avatars`.
4. Tampilan memakai transformasi `f_auto,q_auto` dan lebar sesuai konteks lewat helper `optimizedMediaUrl`, URL non-Cloudinary tidak diubah.
5. Batas upload: foto maks 10 MB, video maks 50 MB, divalidasi di UI dengan pesan bahasa awam.
6. Saat admin atau pemilik menghapus postingan/story, aset Cloudinary ikut dihapus lewat route server `/api/cloudinary/delete` yang memverifikasi pemilik atau admin.

Pembersihan file story kedaluwarsa memakai cron harian Vercel (`vercel.json`, ramah paket Hobby) ke `/api/cron/cleanup-stories`. Route itu menolak tanpa `CRON_SECRET` yang benar, dan butuh `SUPABASE_SERVICE_ROLE_KEY` (server-only) untuk menghapus baris dan aset. Story hilang dari tampilan tepat setelah 24 jam karena query dan UI selalu menyaring `expires_at`, penghapusan file fisik mengikuti jadwal cron.

## Deploy ke Vercel

1. Push folder ini ke repo GitHub kamu (atau upload lewat Vercel CLI).
2. Di https://vercel.com pilih **Add New > Project**, import repo tersebut. Framework Next.js terdeteksi otomatis, tidak perlu ubah build command.
3. Di **Environment Variables**, tambahkan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` dengan nilai dari Supabase, plus env Cloudinary dan cron bila sudah disiapkan (lihat `.env.example`).
4. Klik **Deploy**. Setelah dapat domain, balik ke Supabase **Authentication > URL Configuration** dan pastikan Site URL serta Redirect URL memakai domain Vercel tersebut.
5. Buka domainnya, coba login dengan Google, buat postingan pertama, lalu cek tabel `posts` di Supabase Table Editor.

Kalau env belum diisi di Vercel, situs tetap online dalam mode demo berlabel. Jadi kamu bisa deploy dulu, sambungkan Supabase belakangan.

## Fitur yang sudah jalan

- `/` Feed dengan strip "Lagi rame" (spot dan event), kartu postingan, like dengan animasi, komentar, save, share, tag spot dan kategori.
- `/explore` Grid explore dengan pencarian dan filter kategori (Kuliner, Kopi, Thrift, Konser, Foto, Nongkrong).
- `/spots` dan `/spots/[slug]` Daftar dan detail 7 spot Blok M, link Google Maps, postingan dan event per spot.
- `/events` Daftar event dengan RSVP dan daftar siapa yang datang, supaya orang berani datang dan kenalan di tempat.
- `/create` Form posting dengan preview foto, validasi, pilihan spot dan kategori, dan tag orang secara publik.
- `/profile` Profil sendiri: statistik, grid postingan, tab Saved, edit profil.
- `/profile/[username]` Profil publik dengan tombol follow.
- `/people` Discover people: rekomendasi orang berdasarkan minat yang sama, pencarian, filter minat, spot favorit, tombol follow.
- `/circles` dan `/circles/[slug]` Komunitas per minat (kopi, kuliner, thrift, foto, konser, buku, lari pagi) yang bisa di-join, berisi anggota, postingan terkait, dan event terkait.
- `/onboarding` Onboarding singkat: nama, username, bio, minat, spot favorit. Di mode demo tetap berfungsi dan langsung memengaruhi rekomendasi orang dan circle.
- `/notifications` Notifikasi like, komentar, follow, dan pengingat event.
- `/login` Login hanya dengan Google OAuth, plus `/auth/callback` untuk menyelesaikan login Google.
- Story 24 jam: strip di atas feed dengan ring hitam/putih mengikuti tema untuk belum dilihat, viewer layar penuh dengan progress bar, tap kanan/kiri, tahan untuk jeda, keyboard Esc dan panah, like, report, info spot dan sisa waktu. Tanpa reply DM. Buat story di `/story/create` dengan preview 9:16.
- Report dari user: tombol ikon bendera di postingan, komentar, story, dan profil publik. Alasan Spam, Konten tidak pantas, Pelecehan, Penipuan, Lainnya, plus catatan opsional dan konfirmasi terkirim.
- `/admin` Panel admin khusus role admin: ringkasan, antrean laporan, kelola postingan, komentar, story, user (batasi/aktifkan, jadikan/cabut admin, tidak bisa mencabut diri sendiri), spot, event, circle, dan log moderasi. Non-admin melihat halaman penolakan yang jelas. Di mode demo ada akses admin demo berlabel contoh.
- Media Cloudinary: signed upload foto/video postingan, story, dan avatar langsung dari browser, transformasi otomatis saat tampil, penghapusan aset saat konten dihapus.
- Animasi: transisi halaman, feed stagger, animasi like, indikator navigasi geser, explore reveal saat filter, tab profil geser, skeleton loading. Semua menghormati `prefers-reduced-motion`.
- Mobile-first dengan bottom nav, sidebar di desktop, tap target minimal 44px, fokus keyboard terlihat.

## Batasan MVP, jujur saja

- Mode live Supabase: auth (Google OAuth saja), baca feed, spot, event, circle, story aktif, dan profil dari database, buat postingan dan story, like, save, komentar, follow, join circle, RSVP, edit profil, report, dan seluruh panel admin membaca/menulis data asli saat login sebagai admin. Media tersimpan di Cloudinary bila env-nya terisi.
- Mode demo (env Supabase kosong): semua fitur termasuk panel admin, report, dan story berfungsi lokal dengan data contoh berlabel, tersimpan di browser. Akses admin demo hanya tersedia di mode ini.
- Onboarding minat dan notifikasi di UI saat ini masih memakai state lokal dan data contoh berlabel. Tabelnya sudah ada di schema.
- Angka followers dan attendees pada data contoh diberi label contoh, bukan data asli.
- User yang dibatasi admin tidak bisa posting, komentar, dan membuat story, ditegakkan di RLS dan UI. Belum ada blokir antar-user dan kata terlarang otomatis, moderasinya manual lewat laporan dan panel admin.
- Video bisa untuk postingan dan story pendek. Belum ada reels atau feed video vertikal.
- Foto contoh memakai Unsplash. Ganti dengan foto komunitasmu sendiri setelah ada izin dari fotografernya.

## Struktur folder

```text
app/            halaman (feed, explore, spots, events, create, profile, notifications, login, admin, story)
app/api/        route server Cloudinary sign/delete dan cron pembersihan story
components/     shell navigasi, kartu postingan, profil, report, story strip dan viewer
lib/data.ts     tipe data dan data contoh berlabel
lib/store.tsx   state aplikasi, mode demo lokal, admin/moderasi, story, jalur Supabase dan Cloudinary
lib/supabase.ts klien Supabase dari env
lib/cloudinary.ts helper upload dan transformasi URL media
lib/cloudinary-server.ts helper server-only, signature dan verifikasi sesi
supabase/       schema.sql lengkap untuk setup baru, upgrade-admin.sql untuk pengguna lama
vercel.json     cron harian pembersihan story kedaluwarsa
SETUP-MUDAH.md  panduan setup bahasa awam, termasuk admin dan Cloudinary
DESIGN.md       arah desain dan alasan keputusan (antislop)
ANTISLOP-REPORT.md laporan audit Delivery Gate
```

## Perintah

```bash
npm run dev     # jalan lokal
npm run build   # build produksi, harus lulus sebelum deploy
npm run start   # jalankan hasil build
npm run lint    # cek TypeScript
```
