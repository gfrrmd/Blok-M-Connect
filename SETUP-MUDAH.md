# Setup Blok M Connect, versi paling mudah

Tidak perlu bisa coding. Ikuti urut dari atas, jangan loncat.
Total ada 3 tahap. Tahap 1 membuat website online. Tahap 2 menyambungkan database supaya orang bisa daftar dan posting beneran. Tahap 3 menyambungkan Cloudinary untuk foto, video, dan story. Tahap 3 opsional, tapi sangat direkomendasikan sebelum website dibuka untuk publik, karena tempat simpan file Supabase kecil.

Siapkan dulu akun gratis ini. Daftar pakai tombol "Continue with GitHub" atau email, bebas:

1. GitHub: https://github.com
2. Vercel: https://vercel.com
3. Supabase: https://supabase.com
4. Cloudinary: https://cloudinary.com (untuk tahap 3)

---

## Tahap 1: Website online dulu (sekitar 10 menit)

Di tahap ini website sudah bisa dibuka orang, tapi isinya masih data contoh.

### 1. Upload file ke GitHub

1. Extract file `blok-m-connect.zip` di komputer kamu. Ingat folder hasil extract-nya.
2. Buka https://github.com lalu klik tombol **New** (atau tanda **+** di kanan atas, pilih **New repository**).
3. Isi **Repository name**: `blok-m-connect`
4. Pilih **Public**, lalu klik **Create repository**.
5. Di halaman repo yang baru, klik tulisan **uploading an existing file**.
6. Buka folder hasil extract tadi. Blok semua isi foldernya (bukan foldernya, tapi isinya), lalu seret ke kotak upload di GitHub.
7. Tunggu sampai semua file selesai ter-upload, lalu klik tombol hijau **Commit changes**.

Selesai. File website kamu sekarang ada di GitHub.

### 2. Deploy di Vercel

1. Buka https://vercel.com dan login. Paling mudah login pakai GitHub.
2. Klik **Add New**, lalu **Project**.
3. Cari repo `blok-m-connect`, klik **Import**.
4. Jangan ubah apa pun. Langsung klik **Deploy**.
5. Tunggu 1 sampai 2 menit. Kalau muncul tulisan **Congratulations**, klik **Continue to Dashboard**, lalu klik link domainnya. Bentuknya kira-kira `blok-m-connect.vercel.app`.

Website kamu sudah online. Simpan link domain itu, dipakai di tahap 2.

---

## Tahap 2: Sambungkan database Supabase (sekitar 15 menit)

Di tahap ini orang bisa daftar, login, dan posting beneran.

### 3. Buat database

1. Buka https://supabase.com dan login.
2. Klik **New project**.
3. Isi **Name**: `blok-m-connect`
4. Isi **Database Password** dengan password baru, lalu simpan password itu di tempat aman. Password ini jarang dipakai lagi, tapi jangan sampai hilang.
5. Pilih **Region**: Singapore.
6. Klik **Create new project**, lalu tunggu sampai selesai dibuat (sekitar 2 menit).

### 4. Isi database dengan satu kali copy-paste

1. Di menu kiri Supabase, klik **SQL Editor**.
2. Klik **New query**.
3. Buka file `supabase/schema.sql` dari folder hasil extract tadi. Buka pakai Notepad atau TextEdit saja.
4. Blok semua isinya (Ctrl+A atau Cmd+A), copy, lalu paste ke kotak SQL Editor di Supabase.
5. Klik tombol **Run** di kanan bawah.
6. Kalau muncul tulisan **Success**, berarti database sudah jadi. Tidak perlu mengerti isi file itu.

### 5. Ambil 2 kunci penghubung

1. Di menu kiri bawah Supabase, klik **Project Settings**, lalu **API**.
2. Di halaman itu ada dua hal yang perlu disalin:
   - **Project URL**, bentuknya `https://xxxx.supabase.co`
   - **anon public** key, tulisan panjang di bagian Project API keys.
3. Salin dua-duanya ke catatan sementara. Dua nilai ini yang akan ditempel ke Vercel.

Catatan: anon key memang aman dipakai di website. Yang tidak boleh dibagikan adalah key bernama `service_role`. Jangan pakai yang itu.

### 6. Tempel kunci ke Vercel

1. Buka https://vercel.com, klik project `blok-m-connect`.
2. Klik tab **Settings**, lalu menu **Environment Variables**.
3. Tambahkan yang pertama:
   - **Key**: `NEXT_PUBLIC_SUPABASE_URL`
   - **Value**: tempel Project URL dari Supabase
   - Klik **Save**
4. Tambahkan yang kedua:
   - **Key**: `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **Value**: tempel anon public key dari Supabase
   - Klik **Save**

Tulis Key-nya persis seperti di atas, huruf besar semua.

### 7. Deploy ulang supaya kunci terbaca

1. Masih di Vercel, klik tab **Deployments**.
2. Di baris paling atas, klik tombol titik tiga (**...**) di kanan.
3. Klik **Redeploy**, lalu klik **Redeploy** lagi untuk konfirmasi.
4. Tunggu sampai statusnya **Ready**.

### 8. Izinkan login dari domain kamu

1. Balik ke Supabase, menu kiri klik **Authentication**, lalu **URL Configuration**.
2. Di **Site URL**, isi domain Vercel kamu, contoh: `https://blok-m-connect.vercel.app`
3. Di **Redirect URLs**, klik **Add URL**, isi domain kamu ditambah `/auth/callback`, contoh: `https://blok-m-connect.vercel.app/auth/callback`
4. Klik **Save**.

Ganti contoh domain di atas dengan domain asli kamu dari tahap 1.

### 9. Aktifkan login Google

Login di website ini hanya memakai akun Google, tidak ada login ketik email. Langkah ini wajib supaya tombol **Lanjut dengan Google** bisa dipakai.

1. Di Supabase, menu kiri klik **Authentication**, lalu **Providers**, lalu **Google**.
2. Nyalakan sakelar **Enable Sign in with Google**. Di halaman itu ada **Callback URL** bentuknya `https://xxxx.supabase.co/auth/v1/callback`. Salin URL itu, jangan diubah.
3. Buka https://console.cloud.google.com, login dengan akun Google kamu, lalu buat project baru kalau diminta. Beri nama `Blok M Connect`.
4. Di menu Google Cloud, buka **APIs & Services**, lalu **OAuth consent screen**. Pilih **External**, isi nama aplikasi `Blok M Connect` dan email kamu, lalu simpan sampai selesai. Kalau statusnya masih **Testing**, tambahkan email Google kamu sendiri di bagian **Test users**, atau klik **Publish app** supaya semua orang bisa login.
5. Masih di **APIs & Services**, buka **Credentials**, klik **Create Credentials**, pilih **OAuth client ID**.
6. Di **Application type**, pilih **Web application**. Beri nama `Blok M Connect`.
7. Di **Authorized redirect URIs**, klik **Add URI**, lalu tempel Callback URL dari Supabase di langkah 2. Klik **Create**.
8. Google menampilkan **Client ID** dan **Client Secret**. Salin dua-duanya.
9. Balik ke halaman provider Google di Supabase tadi. Tempel Client ID dan Client Secret ke kolomnya, lalu klik **Save**.

Client Secret hanya ditempel di Supabase. Jangan taruh di Vercel, GitHub, atau kirim ke siapa pun.

---

## Cek hasilnya

1. Buka domain Vercel kamu.
2. Klik **Login**, lalu klik **Lanjut dengan Google**.
3. Pilih akun Google kamu. Kamu akan kembali ke website dalam keadaan sudah login.
4. Coba buat satu postingan. Kalau postingan muncul di feed, setup berhasil.
5. Ingat username kamu. Lihat di halaman **Profil**, tulisan yang diawali tanda @. Username ini dipakai untuk menjadikan diri kamu admin di bawah.

---

## Jadikan diri kamu admin (penting, 2 menit)

Admin bisa membuka panel moderasi: mengecek laporan, menyembunyikan atau menghapus postingan dan komentar yang melanggar, membatasi akun yang nakal, dan mengatur spot, event, serta circle. Tanpa langkah ini, tidak ada yang bisa moderasi.

1. Pastikan kamu sudah pernah login di website kamu sendiri, minimal satu kali. Ini membuat akunmu tercatat di database.
2. Buka halaman **Profil** di website, catat username kamu, yaitu tulisan setelah tanda @. Contoh: kalau tertulis @rani.makan, username kamu adalah rani.makan.
3. Buka https://supabase.com, masuk ke project kamu.
4. Di menu kiri, klik **SQL Editor**, lalu klik **New query**.
5. Copy perintah di bawah ini, lalu paste ke kotak SQL Editor:

```sql
update public.profiles set role = 'admin' where username = 'username_kamu';
```

6. Ganti tulisan `username_kamu` dengan username kamu sendiri. Tanda petiknya jangan dihapus. Contoh jadinya:

```sql
update public.profiles set role = 'admin' where username = 'rani.makan';
```

7. Klik tombol **Run**.
8. Balik ke website kamu, refresh halamannya. Menu **Admin** akan muncul di menu samping (di HP, ikon perisai di kanan atas). Klik menu itu untuk membuka panel moderasi.

Kalau menu Admin belum muncul, logout lalu login lagi sekali. Kalau masih belum, cek lagi ejaan username-nya, harus persis sama.

Menjadikan orang lain admin: setelah kamu admin, buka panel **Admin**, tab **User**, cari orangnya, klik **Jadikan admin**. Tidak perlu SQL lagi. Kamu tidak bisa mencabut admin diri sendiri dari panel, ini sengaja supaya komunitas tidak kehilangan admin satu-satunya.

---

## Tahap 3: Cloudinary untuk foto, video, dan story (sekitar 10 menit)

Kenapa perlu: foto postingan, story, dan foto profil adalah file paling besar. Kalau disimpan di Supabase, tempatnya cepat penuh. Cloudinary khusus menyimpan media, Supabase cukup menyimpan link-nya. Bucket storage Supabase tidak perlu dipakai untuk media besar.

Story 24 jam juga butuh Cloudinary. Tanpa tahap ini, story belum bisa dibuat di mode live.

1. Buka https://cloudinary.com, daftar akun gratis, lalu login.
2. Setelah login, kamu masuk ke **Dashboard**. Di halaman itu ada tiga hal yang perlu disalin:
   - **Cloud name**
   - **API Key**
   - **API Secret** (biasanya harus klik ikon mata dulu untuk melihatnya)
3. Salin tiga-tiganya ke catatan sementara.
4. Buka https://vercel.com, klik project `blok-m-connect`.
5. Klik tab **Settings**, lalu menu **Environment Variables**.
6. Tambahkan tiga baris ini satu per satu, klik **Save** setiap selesai satu baris:
   - **Key**: `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, **Value**: Cloud name kamu
   - **Key**: `CLOUDINARY_API_KEY`, **Value**: API Key kamu
   - **Key**: `CLOUDINARY_API_SECRET`, **Value**: API Secret kamu
7. Tulis Key-nya persis seperti di atas. Dua baris terakhir jangan diberi awalan NEXT_PUBLIC.
8. Deploy ulang: klik tab **Deployments**, klik titik tiga (**...**) di baris paling atas, klik **Redeploy**, lalu **Redeploy** lagi. Tunggu sampai **Ready**.
9. Tes: login di website, buat satu story foto. Kalau story muncul di strip atas feed, Cloudinary sudah tersambung.

Penting soal keamanan: **API Secret hanya ditempel di Vercel**. Jangan kirim ke siapa pun, jangan taruh di GitHub, jangan screenshot lalu dibagikan. Siapa pun yang punya API Secret bisa mengutak-atik media kamu.

### Pembersihan story otomatis (opsional, 5 menit)

Story hilang dari tampilan tepat setelah 24 jam, itu sudah otomatis. File aslinya di Cloudinary dibersihkan oleh jadwal harian. Supaya pembersihan file itu jalan, tambahkan dua baris lagi di Vercel **Environment Variables**:

1. **Key**: `CRON_SECRET`, **Value**: tulisan acak panjang buatanmu sendiri, misalnya gabungan huruf dan angka yang tidak bisa ditebak. Simpan baik-baik.
2. **Key**: `SUPABASE_SERVICE_ROLE_KEY`, **Value**: dari Supabase, menu **Project Settings > API**, bagian **service_role**. Klik untuk menyalinnya.
3. Deploy ulang seperti langkah 8 di atas.

Dua nilai ini juga rahasia, hanya ditempel di Vercel. Jadwal pembersihannya sudah diatur otomatis tiap hari, kamu tidak perlu menjalankan apa pun. Kalau tahap opsional ini dilewati, story tetap hilang dari tampilan setelah 24 jam, hanya file lamanya menumpuk di Cloudinary.

---

## Cara moderasi (untuk admin)

1. Login, lalu buka menu **Admin**.
2. Tab **Laporan** adalah antrean utama. Setiap laporan dari user masuk ke sini. Kamu bisa:
   - **Sembunyikan konten**: konten hilang dari publik, tapi masih bisa ditampilkan lagi. Ini pilihan paling aman kalau ragu.
   - **Hapus konten**: konten dihapus permanen, file medianya juga dihapus dari Cloudinary.
   - **Batasi akun**: untuk laporan profil. Orang itu tidak bisa posting, komentar, dan membuat story.
   - **Abaikan laporan**: laporan ditutup tanpa tindakan.
   - **Tandai selesai**: laporan ditutup karena sudah kamu cek.
3. Tab **Postingan**, **Komentar**, dan **Story**: cari konten, sembunyikan, tampilkan lagi, atau hapus.
4. Tab **User**: cari orang, lihat profilnya, batasi atau aktifkan lagi akunnya, jadikan admin atau cabut admin.
5. Tab **Spot**, **Event**, dan **Circle**: tambah, edit, dan hapus isi komunitas tanpa coding.
6. Tab **Log**: semua aksi moderasi tercatat di sini, siapa melakukan apa dan kapan.

User biasa melaporkan konten lewat tombol **Laporkan** (ikon bendera) di postingan, komentar, story, dan profil orang lain.

---

## Sudah pernah setup versi lama?

Kalau kamu sudah menjalankan `supabase/schema.sql` versi sebelum ada admin dan story, jangan jalankan ulang file itu. Cukup jalankan file upgrade-nya sekali:

1. Buka Supabase, menu **SQL Editor**, klik **New query**.
2. Buka file `supabase/upgrade-admin.sql` dari folder hasil extract, copy seluruh isinya, paste, klik **Run**.
3. Lanjut ke bagian "Jadikan diri kamu admin" di atas.

Pengguna baru tidak perlu file upgrade, karena `schema.sql` yang sekarang sudah termasuk admin, moderasi, Cloudinary, dan story dalam satu kali copy-paste.

## Kalau ada yang error

- **Website online tapi masih data contoh:** kunci di langkah 6 belum terbaca. Ulangi langkah 7 (Redeploy).
- **Login Google error atau nyangkut:** cek langkah 8 dan 9. Site URL dan Redirect URL harus sama persis dengan domain kamu, Callback URL di Google harus sama persis dengan yang di Supabase, dan provider Google di Supabase harus sudah menyala dan tersimpan.
- **Akun Google ditolak saat login:** kalau OAuth consent screen di Google masih status Testing, hanya email di daftar Test users yang bisa masuk. Tambahkan email itu, atau Publish app.
- **Run SQL error:** pastikan yang di-paste adalah seluruh isi file `supabase/schema.sql`, bukan sebagian. Kalau sudah pernah Run dan error karena tabel sudah ada, itu tandanya database sebenarnya sudah jadi, lanjut saja ke langkah 5.
- **Menu Admin tidak muncul:** pastikan perintah menjadikan admin sudah di-Run dan username-nya persis sama, lalu logout dan login lagi.
- **Upload foto atau story gagal:** cek tiga env Cloudinary di Vercel sudah benar dan sudah redeploy. Foto maksimal 10 MB, video maksimal 50 MB.
- **Story tidak bisa dibuat:** story memang butuh Cloudinary. Selesaikan tahap 3 dulu.

## Yang belum termasuk

Login hanya memakai akun Google. Tidak ada login atau daftar dengan mengetik email, jadi langkah 9 tidak bisa dilewati kalau website mau dibuka untuk publik.
