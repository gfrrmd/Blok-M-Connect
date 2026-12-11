import { EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <EmptyState
      title="Halaman ini tidak ada di Blok M"
      text="Mungkin linknya salah ketik, atau halamannya sudah pindah. Balik ke feed saja."
      href="/"
      action="Balik ke feed"
    />
  );
}
