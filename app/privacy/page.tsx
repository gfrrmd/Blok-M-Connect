import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/ui";

export const metadata: Metadata = {
  title: "Kebijakan Privasi · Blok M Connect",
  description: "Cara Blok M Connect memakai data akun dan konten kamu.",
};

export default function PrivacyPage() {
  return (
    <PageShell title="Kebijakan Privasi" intro="Terakhir diperbarui: 14 Desember 2026">
      <section className="panel legal-page">
        <p>
          Blok M Connect adalah website komunitas untuk orang-orang yang nongkrong, jalan, dan
          berkegiatan di kawasan Blok M, Jakarta. Halaman ini menjelaskan data apa yang kami
          pakai dan untuk apa, dengan bahasa sederhana.
        </p>

        <h2>Data akun Google yang kami terima</h2>
        <p>
          Kamu masuk memakai akun Google. Dari Google kami hanya menerima nama, alamat email,
          dan foto profil kamu. Kami tidak menerima kata sandi Google kamu, dan kami tidak
          membaca email, file, atau data Google lain milikmu.
        </p>
        <ul>
          <li><strong>Nama dan foto profil</strong> dipakai sebagai nama tampilan dan foto awal profilmu. Keduanya bisa kamu ubah kapan saja di Edit profil.</li>
          <li><strong>Alamat email</strong> dipakai untuk mengenali akunmu saat login dan untuk keperluan keamanan akun. Emailmu tidak ditampilkan ke pengguna lain.</li>
          <li><strong>Username, bio, minat, dan spot favorit</strong> adalah data yang kamu isi sendiri saat membuat profil.</li>
        </ul>

        <h2>Konten yang kamu unggah</h2>
        <p>
          Foto, video, caption, komentar, dan story yang kamu unggah tersimpan di layanan
          penyimpanan kami dan ditampilkan ke pengguna lain sesuai fitur yang kamu pakai,
          misalnya feed, profil, circle, dan event. Jangan unggah data pribadi sensitif milikmu
          atau orang lain.
        </p>
        <p>
          <strong>Story hanya tampil 24 jam.</strong> Setelah lewat 24 jam story hilang dari
          tampilan, lalu file dan datanya dihapus dari penyimpanan kami pada pembersihan
          berkala berikutnya.
        </p>

        <h2>Pengajuan event dan circle</h2>
        <p>
          Event dan circle yang kamu ajukan akan dicek admin dulu sebelum tampil untuk semua
          orang. Selama menunggu, pengajuanmu hanya terlihat oleh kamu dan admin.
        </p>

        <h2>Moderasi oleh admin</h2>
        <p>
          Admin komunitas bisa melihat laporan pengguna, menyembunyikan atau menghapus konten
          yang melanggar aturan, membatasi akun yang bermasalah, serta menyetujui atau menolak
          pengajuan event dan circle. Tindakan moderasi dicatat di log admin.
        </p>

        <h2>Yang tidak kami lakukan</h2>
        <ul>
          <li>Kami tidak menjual data pribadimu.</li>
          <li>Kami tidak memakai data akun Google kamu untuk iklan.</li>
          <li>Kami tidak meminta kata sandi di luar halaman login resmi Google.</li>
        </ul>

        <h2>Menghapus data kamu</h2>
        <p>
          Kamu bisa menghapus postingan, komentar, dan story milikmu sendiri dari dalam aplikasi.
          Untuk meminta penghapusan akun dan data profilmu, hubungi admin lewat akun resmi
          Blok M Connect di dalam aplikasi (profil terverifikasi admin). Permintaan akan kami
          proses setelah memastikan akun itu memang milikmu.
        </p>

        <h2>Perubahan kebijakan</h2>
        <p>
          Kalau kebijakan ini berubah, versi terbaru akan tampil di halaman ini dengan tanggal
          pembaruan yang baru.
        </p>

        <p>
          Lihat juga <Link href="/terms">Syarat Layanan</Link> kami.
        </p>
      </section>
    </PageShell>
  );
}
