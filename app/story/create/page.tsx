"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ClockCountdown, ImageSquare, PaperPlaneTilt, UploadSimple } from "@phosphor-icons/react";
import { validateMediaFile } from "@/lib/cloudinary";
import { useStore } from "@/lib/store";
import { DemoBanner, PageShell } from "@/components/ui";

export default function CreateStoryPage() {
  const router = useRouter();
  const { spots, createStory, showToast, isSuspended, cloudinaryConfigured, userEmail, isDemoMode } = useStore();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [caption, setCaption] = useState("");
  const [spotSlug, setSpotSlug] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = (selected: File | null) => {
    if (!selected) return;
    const problem = validateMediaFile(selected, "any");
    if (problem) { setError(problem); return; }
    setError(null);
    setFile(selected);
    setMediaType(selected.type.startsWith("video/") ? "video" : "image");
    setPreview(URL.createObjectURL(selected));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !preview) { setError("Pilih foto atau video dulu untuk story."); return; }
    setSubmitting(true);
    setError(null);
    try {
      await createStory({ file, previewUrl: preview, mediaType, caption: caption.trim(), spotSlug: spotSlug || undefined });
      showToast("Story tayang. Hilang sendiri setelah 24 jam.");
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Story gagal dikirim. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell title="Buat story" intro="Satu momen Blok M hari ini. Story hilang dari tampilan setelah 24 jam, file-nya dibersihkan otomatis.">
      <DemoBanner />
      {isSuspended ? (
        <p className="form-error" role="alert">Akun kamu sedang dibatasi admin, jadi belum bisa membuat story. Hubungi admin komunitas kalau ini keliru.</p>
      ) : null}
      {!isDemoMode && userEmail && !cloudinaryConfigured ? (
        <p className="banner" role="note">
          <ClockCountdown size={22} weight="duotone" aria-hidden="true" />
          <span>Story butuh Cloudinary supaya storage Supabase tidak penuh. Admin perlu menyambungkan Cloudinary dulu, panduannya ada di SETUP-MUDAH.md.</span>
        </p>
      ) : null}
      <form onSubmit={submit} className="create-grid" noValidate>
        <motion.section className="panel" initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }}>
          <div className="field">
            <label htmlFor="story-media">Foto atau video story</label>
            <div className="story-preview">
              {preview ? (
                mediaType === "video" ? (
                  <video src={preview} controls playsInline aria-label="Preview video story" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="Preview foto story" width={450} height={800} />
                )
              ) : (
                <div>
                  <ImageSquare size={52} weight="duotone" color="#B93E02" aria-hidden="true" />
                  <p><strong>Belum ada media dipilih.</strong></p>
                  <p className="muted">Foto tegak paling enak. Foto maks 10 MB, video pendek maks 50 MB.</p>
                </div>
              )}
            </div>
            <input
              ref={fileRef} id="story-media" type="file" accept="image/*,video/*" className="sr-only"
              onChange={(e) => onFile(e.target.files?.[0] ?? null)}
            />
            <button type="button" className="btn btn-outline" onClick={() => fileRef.current?.click()}>
              <UploadSimple size={20} aria-hidden="true" /> Pilih foto atau video
            </button>
          </div>
        </motion.section>
        <motion.section className="panel" initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, delay: 0.06 }}>
          <div className="field">
            <label htmlFor="story-caption">Caption singkat (boleh kosong)</label>
            <input id="story-caption" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={120} placeholder="Contoh: antre kopi sore ini" />
            <small className="muted">{caption.length}/120 karakter</small>
          </div>
          <div className="field">
            <label htmlFor="story-spot">Spot (boleh kosong)</label>
            <select id="story-spot" value={spotSlug} onChange={(e) => setSpotSlug(e.target.value)}>
              <option value="">Tanpa spot</option>
              {spots.map((spot) => <option key={spot.id} value={spot.slug}>{spot.name}</option>)}
            </select>
          </div>
          <p className="muted">Tidak ada reply DM di story. Orang bisa menyukai, lalu kenalan lewat komentar postingan, circle, atau event.</p>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button type="submit" className="btn btn-primary full" disabled={submitting || isSuspended}>
            <PaperPlaneTilt size={20} weight="fill" aria-hidden="true" />
            {submitting ? "Mengirim..." : "Tayangkan story 24 jam"}
          </button>
        </motion.section>
      </form>
    </PageShell>
  );
}
