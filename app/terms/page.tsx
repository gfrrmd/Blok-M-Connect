import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/ui";

export const metadata: Metadata = {
  title: "Syarat Layanan · Blok M Connect",
  description: "Aturan memakai Blok M Connect.",
};

export default function TermsPage() {
  return (
    <PageShell title="Syarat Layanan" intro="Terakhir diperbarui: 14 Desember 2026">
      <section className="panel legal-page">
        <p>
          Blok M Connect adalah website komunitas untuk berbagi momen, spot, event, dan circle
          di kawasan Blok M, Jakarta. Dengan masuk dan memakai layanan ini, kamu setuju dengan
          aturan di bawah ini.
        </p>

        <h2>Akun kamu</h2>
        <ul>
          <li>Masuk memakai akun Google milikmu sendiri. Jangan memakai akun orang lain.</li>
          <li>Jaga keamanan akun Google kamu; aktivitas dari akunmu adalah tanggung jawabmu.</li>
          <li>Username dan nama tampilan tidak boleh meniru orang lain atau akun resmi.</li>
        </ul>

        <h2>Konten yang kamu unggah</h2>
        <ul>
          <li>Unggah hanya foto, video, dan tulisan yang kamu punya hak untuk membagikannya.</li>
          <li>Dilarang mengunggah konten yang melanggar hukum, pornografi, ujaran kebencian, pelecehan, penipuan, spam, atau data pribadi orang lain tanpa izin.</li>
          <li>Kontenmu tetap milikmu. Dengan mengunggahnya, kamu memberi izin kepada Blok M Connect untuk menampilkannya di dalam layanan ini.</li>
          <li>Story hanya tampil 24 jam, lalu dihapus dari tampilan dan penyimpanan kami.</li>
        </ul>

        <h2>Event dan circle</h2>
        <p>
          Pengguna bisa mengajukan event dan circle. Pengajuan akan dicek admin dan baru tampil
          untuk semua orang setelah disetujui. Admin bisa menolak pengajuan yang tidak sesuai
          aturan atau tidak relevan dengan komunitas Blok M.
        </p>

        <h2>Moderasi</h2>
        <p>
          Admin berhak menyembunyikan atau menghapus konten, menolak pengajuan, dan membatasi
          atau menonaktifkan akun yang melanggar aturan ini, dengan atau tanpa pemberitahuan
          sebelumnya bila pelanggarannya berat. Kamu bisa melaporkan konten yang bermasalah
          lewat tombol laporkan di dalam aplikasi.
        </p>

        <h2>Layanan apa adanya</h2>
        <p>
          Blok M Connect adalah layanan komunitas yang disediakan apa adanya. Kami berusaha
          menjaganya tetap berjalan, tetapi tidak menjamin layanan selalu tersedia tanpa
          gangguan. Informasi event dan spot berasal dari komunitas; cek lagi sebelum berangkat.
        </p>

        <h2>Kontak</h2>
        <p>
          Pertanyaan soal aturan ini bisa disampaikan ke admin lewat akun resmi Blok M Connect
          di dalam aplikasi (profil terverifikasi admin).
        </p>

        <h2>Perubahan syarat</h2>
        <p>
          Syarat ini bisa berubah mengikuti perkembangan layanan. Versi terbaru selalu tampil
          di halaman ini dengan tanggal pembaruan yang baru.
        </p>

        <p>
          Lihat juga <Link href="/privacy">Kebijakan Privasi</Link> kami.
        </p>
      </section>
    </PageShell>
  );
}
