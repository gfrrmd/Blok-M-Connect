"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CaretRight, ClockCountdown, ImageSquare, MapPin, TextT, UploadSimple, X } from "@phosphor-icons/react";
import { validateMediaFile } from "@/lib/cloudinary";
import { useStore } from "@/lib/store";
import { ImageCropper, STORY_ASPECT, type CropResult } from "@/components/image-cropper";
import { FeedSkeleton } from "@/components/ui";
import { MusicPicker } from "@/components/music";
import type { MusicTrack } from "@/lib/music";
import { VideoEditor } from "@/components/video-media";
import {
  MAX_STORY_VIDEO_SECONDS,
  defaultVideoFraming,
  initialVideoSegment,
  readVideoMetadata,
  type VideoFraming,
} from "@/lib/video";

export default function CreateStoryPage() {
  const router = useRouter();
  const { spots, createStory, showToast, isSuspended, cloudinaryConfigured, userEmail, isDemoMode, isGuest, authReady } = useStore();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [caption, setCaption] = useState("");
  const [spotSlug, setSpotSlug] = useState("");
  const [music, setMusic] = useState<MusicTrack | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cropSrc, setCropSrc] = useState("");
  const [videoFraming, setVideoFraming] = useState<VideoFraming>(defaultVideoFraming);
  const [validatingVideo, setValidatingVideo] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const cropPendingRef = useRef<Promise<CropResult> | null>(null);

  // Guest di mode live hanya preview: halaman story mengarah ke login.
  useEffect(() => {
    if (authReady && isGuest) router.replace("/login");
  }, [authReady, isGuest, router]);

  const onFile = async (selected: File | null) => {
    if (!selected) return;
    const problem = validateMediaFile(selected, "any");
    if (problem) { setError(problem); return; }
    setError(null);
    if (selected.type.startsWith("video/")) {
      setValidatingVideo(true);
      try {
        const metadata = await readVideoMetadata(selected);
        cropPendingRef.current = null;
        setCropSrc("");
        setFile(selected);
        setMediaType("video");
        setPreview(URL.createObjectURL(selected));
        setVideoFraming({ ...defaultVideoFraming, sourceDurationSeconds: metadata.durationSeconds, ...initialVideoSegment(metadata.durationSeconds, MAX_STORY_VIDEO_SECONDS) });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Video belum bisa dibaca. Coba file lain.");
      } finally {
        setValidatingVideo(false);
      }
      return;
    }
    // Hasil crop lama tidak boleh ikut terkirim; crop baru auto-apply.
    setFile(null);
    setPreview("");
    const reader = new FileReader();
    reader.onload = () => setCropSrc(String(reader.result));
    reader.readAsDataURL(selected);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file && !cropSrc) { setError("Pilih foto atau video dulu untuk story."); return; }
    setSubmitting(true);
    setError(null);
    try {
      // Tunggu crop auto-apply terbaru bila masih diproses.
      const crop = cropPendingRef.current ? await cropPendingRef.current : null;
      const finalFile = crop?.file ?? file;
      const finalPreview = crop?.previewUrl ?? preview;
      if (!finalFile || !finalPreview) { setError("Pilih foto atau video dulu untuk story."); return; }
      await createStory({
        file: finalFile, previewUrl: finalPreview, mediaType, caption: caption.trim(),
        spotSlug: spotSlug || undefined, music,
        videoDurationSeconds: mediaType === "video" ? videoFraming.durationSeconds : undefined,
        videoTrimStartSeconds: mediaType === "video" ? videoFraming.trimStartSeconds : undefined,
        videoTrimEndSeconds: mediaType === "video" ? videoFraming.trimEndSeconds : undefined,
        videoFocusX: mediaType === "video" ? videoFraming.focusX : undefined,
        videoFocusY: mediaType === "video" ? videoFraming.focusY : undefined,
        videoZoom: mediaType === "video" ? videoFraming.zoom : undefined,
      });
      showToast("Story tayang. Hilang sendiri setelah 24 jam.");
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Story gagal dikirim. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady || isGuest) return <FeedSkeleton />;

  return (
    <motion.div
      className="story-create-wrap"
      initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <form id="story-create-form" onSubmit={submit} noValidate>
        <header className="story-create-topbar">
          <button
            type="button" className="story-create-close" aria-label="Batal buat story"
            onClick={() => { if (window.history.length > 1) router.back(); else router.push("/"); }}
          >
            <X size={26} aria-hidden="true" />
          </button>
          <h1>Story baru</h1>
          <button type="submit" className="story-create-share" disabled={submitting || validatingVideo || isSuspended || (!file && !cropSrc)}>
            {validatingVideo ? "Mengecek..." : submitting ? "Mengirim..." : "Bagikan"}
          </button>
        </header>

        {isSuspended ? (
          <p className="form-error story-create-alert" role="alert">Akun kamu sedang dibatasi admin, jadi belum bisa membuat story.</p>
        ) : null}
        {!isDemoMode && userEmail && !cloudinaryConfigured ? (
          <p className="banner story-create-alert" role="note">
            <ClockCountdown size={20} weight="duotone" aria-hidden="true" />
            <span>Story belum tersedia saat ini.</span>
          </p>
        ) : null}

        <section className="story-create-media" aria-label="Foto atau video story">
          {cropSrc ? (
            <div className="story-cropper">
              <ImageCropper
                src={cropSrc}
                options={[{ label: "9:16", aspect: STORY_ASPECT }]}
                maxFrameWidth={205}
                onChange={(result) => { setFile(result.file); setMediaType("image"); setPreview(result.previewUrl); }}
                onPendingChange={(pending) => { cropPendingRef.current = pending; }}
                onReplace={() => fileRef.current?.click()}
                onError={setError}
              />
            </div>
          ) : preview ? (
            mediaType === "video" ? (
              <VideoEditor
                src={preview}
                aspect={STORY_ASPECT}
                options={[{ label: "9:16", aspect: STORY_ASPECT }]}
                framing={videoFraming}
                maxSegmentSeconds={MAX_STORY_VIDEO_SECONDS}
                onFramingChange={setVideoFraming}
                onReplace={() => fileRef.current?.click()}
                compact
              />
            ) : (
              <div className="story-create-preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Preview foto story" width={450} height={800} />
                <button type="button" className="create-change" onClick={() => fileRef.current?.click()}>
                  <UploadSimple size={17} aria-hidden="true" /> Ganti
                </button>
              </div>
            )
          ) : (
            <button type="button" className="story-create-empty" onClick={() => fileRef.current?.click()}>
              <ImageSquare size={48} weight="duotone" color="currentColor" aria-hidden="true" />
              <strong>{validatingVideo ? "Mengecek video..." : "Pilih foto atau video"}</strong>
              <span>Pilih potongan video maksimal 15 detik. Hilang setelah 24 jam.</span>
            </button>
          )}
          <input
            ref={fileRef} id="story-media" type="file" accept="image/*,video/*" className="sr-only"
            aria-label="Pilih foto atau video story"
            onChange={(e) => { void onFile(e.target.files?.[0] ?? null); e.target.value = ""; }}
          />
        </section>

        <div className="story-create-list">
          <div className="story-create-row">
            <TextT size={23} aria-hidden="true" />
            <label htmlFor="story-caption">Caption</label>
            <span className="story-create-field">
              <input
                id="story-caption" value={caption} onChange={(e) => setCaption(e.target.value)}
                maxLength={120} placeholder="Tulis caption (opsional)"
              />
              <small aria-hidden="true">{caption.length}/120</small>
            </span>
          </div>
          <MusicPicker value={music} onChange={setMusic} rowClassName="story-create-row" />
          <div className="story-create-row">
            <MapPin size={23} aria-hidden="true" />
            <label htmlFor="story-spot">Spot</label>
            <span className="story-create-value">
              <select id="story-spot" value={spotSlug} onChange={(e) => setSpotSlug(e.target.value)}>
                <option value="">Tanpa spot</option>
                {spots.map((spot) => <option key={spot.id} value={spot.slug}>{spot.name}</option>)}
              </select>
              <CaretRight size={17} aria-hidden="true" />
            </span>
          </div>
        </div>

        {error ? <p className="form-error story-create-alert" role="alert">{error}</p> : null}
        {isDemoMode && !cropSrc ? <p className="story-create-note">Mode demo.</p> : null}
      </form>
    </motion.div>
  );
}
