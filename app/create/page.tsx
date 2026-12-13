"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  CaretRight, ImageSquare, MagnifyingGlass, MapPin, Tag, UploadSimple, UserPlus, X,
} from "@phosphor-icons/react";
import { categories, type Category } from "@/lib/data";
import { validateMediaFile } from "@/lib/cloudinary";
import { useStore } from "@/lib/store";
import { Avatar, DemoBanner, FeedSkeleton, VerifiedBadge } from "@/components/ui";
import { ImageCropper, type CropResult } from "@/components/image-cropper";
import { MusicPicker } from "@/components/music";
import type { MusicTrack } from "@/lib/music";
import { VideoEditor } from "@/components/video-media";
import {
  MAX_POST_VIDEO_SECONDS,
  defaultVideoFraming,
  initialVideoSegment,
  readVideoMetadata,
  type VideoFraming,
} from "@/lib/video";

const fallbackImage = "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=1080&q=80&auto=format&fit=crop";

function CreateInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { spots, createPost, showToast, userEmail, isDemoMode, profiles, profile, isSuspended, isGuest, authReady } = useStore();
  const [caption, setCaption] = useState("");
  const [spotSlug, setSpotSlug] = useState(params.get("spot") ?? "melawai-little-tokyo");
  const [category, setCategory] = useState<Category>("Kuliner");
  const [image, setImage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mentions, setMentions] = useState<string[]>([]);
  const [music, setMusic] = useState<MusicTrack | null>(null);
  const [tagQuery, setTagQuery] = useState("");
  const tagResults = tagQuery.trim()
    ? profiles
        .filter((person) => person.username !== profile.username && !mentions.includes(person.username))
        .filter((person) => {
          const q = tagQuery.trim().toLowerCase().replace(/^@/, "");
          return person.username.toLowerCase().includes(q) || person.displayName.toLowerCase().includes(q);
        })
        .slice(0, 6)
    : [];
  const [cropSrc, setCropSrc] = useState("");
  const [aspect, setAspect] = useState(3 / 4);
  const [videoFraming, setVideoFraming] = useState<VideoFraming>(defaultVideoFraming);
  const [validatingVideo, setValidatingVideo] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const cropPendingRef = useRef<Promise<CropResult> | null>(null);

  // Guest di mode live hanya preview: halaman posting mengarah ke login.
  useEffect(() => {
    if (authReady && isGuest) router.replace("/login");
  }, [authReady, isGuest, router]);

  const onFile = async (selected: File | null) => {
    if (!selected) return;
    const problem = validateMediaFile(selected, "any");
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    if (selected.type.startsWith("video/")) {
      setValidatingVideo(true);
      try {
        const metadata = await readVideoMetadata(selected);
        cropPendingRef.current = null;
        setCropSrc("");
        setFile(selected);
        setImage(URL.createObjectURL(selected));
        setVideoFraming({ ...defaultVideoFraming, sourceDurationSeconds: metadata.durationSeconds, ...initialVideoSegment(metadata.durationSeconds, MAX_POST_VIDEO_SECONDS) });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Video belum bisa dibaca. Coba file lain.");
      } finally {
        setValidatingVideo(false);
      }
      return;
    }
    setFile(null);
    setImage("");
    const reader = new FileReader();
    reader.onload = () => setCropSrc(String(reader.result));
    reader.readAsDataURL(selected);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const crop = cropPendingRef.current ? await cropPendingRef.current : null;
      await createPost({
        caption: caption.trim(), spotSlug, category,
        image: crop?.previewUrl || image || fallbackImage,
        file: crop?.file ?? file, mentions,
        aspectRatio: crop?.aspect ?? aspect, music,
        videoDurationSeconds: file?.type.startsWith("video/") ? videoFraming.durationSeconds : undefined,
        videoTrimStartSeconds: file?.type.startsWith("video/") ? videoFraming.trimStartSeconds : undefined,
        videoTrimEndSeconds: file?.type.startsWith("video/") ? videoFraming.trimEndSeconds : undefined,
        videoFocusX: file?.type.startsWith("video/") ? videoFraming.focusX : undefined,
        videoFocusY: file?.type.startsWith("video/") ? videoFraming.focusY : undefined,
        videoZoom: file?.type.startsWith("video/") ? videoFraming.zoom : undefined,
      });
      showToast("Postingan berhasil dibagikan.");
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Postingan gagal dikirim. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady || isGuest) return <FeedSkeleton />;

  return (
    <motion.div
      className="create-wrap"
      initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <form onSubmit={submit} noValidate>
        <header className="create-topbar">
          <button
            type="button" className="create-close" aria-label="Batal posting"
            onClick={() => { if (window.history.length > 1) router.back(); else router.push("/"); }}
          >
            <X size={26} aria-hidden="true" />
          </button>
          <h1>Posting baru</h1>
          <button type="submit" className="create-share" disabled={submitting || validatingVideo || isSuspended}>
            {validatingVideo ? "Mengecek..." : submitting ? "Mengirim..." : "Bagikan"}
          </button>
        </header>

        <DemoBanner />
        {isSuspended ? (
          <p className="form-error create-alert" role="alert">Akun kamu sedang dibatasi admin, jadi belum bisa posting. Hubungi admin komunitas kalau ini keliru.</p>
        ) : null}

        <section className="create-media" aria-label="Foto atau video postingan">
          {cropSrc ? (
            <div className="create-cropper">
              <ImageCropper
                src={cropSrc}
                options={[{ label: "1:1", aspect: 1 }, { label: "3:4", aspect: 3 / 4 }, { label: "4:3", aspect: 4 / 3 }, { label: "16:9", aspect: 16 / 9 }]}
                initialAspect={aspect}
                onChange={(result) => { setFile(result.file); setImage(result.previewUrl); setAspect(result.aspect); }}
                onPendingChange={(pending) => { cropPendingRef.current = pending; }}
                onReplace={() => fileRef.current?.click()}
                onError={setError}
              />
            </div>
          ) : image ? (
            file?.type.startsWith("video/") ? (
              <VideoEditor
                src={image}
                aspect={aspect}
                options={[{ label: "1:1", aspect: 1 }, { label: "3:4", aspect: 3 / 4 }, { label: "4:3", aspect: 4 / 3 }, { label: "16:9", aspect: 16 / 9 }]}
                framing={videoFraming}
                maxSegmentSeconds={MAX_POST_VIDEO_SECONDS}
                onAspectChange={setAspect}
                onFramingChange={setVideoFraming}
                onReplace={() => fileRef.current?.click()}
              />
            ) : (
              <div className="create-preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} alt="Preview foto yang akan diposting" width={800} height={600} style={{ aspectRatio: aspect }} />
                <button type="button" className="create-change" onClick={() => fileRef.current?.click()}>
                  <UploadSimple size={17} aria-hidden="true" /> Ganti
                </button>
              </div>
            )
          ) : (
            <button type="button" className="create-empty" onClick={() => fileRef.current?.click()}>
              <ImageSquare size={54} weight="duotone" color="currentColor" aria-hidden="true" />
              <strong>{validatingVideo ? "Mengecek video..." : "Pilih foto atau video"}</strong>
              <span>Pilih potongan video maksimal 60 detik.</span>
            </button>
          )}
          <input
            ref={fileRef} id="post-photo" type="file" accept="image/*,video/*" className="sr-only"
            aria-label="Pilih foto atau video postingan"
            onChange={(e) => { void onFile(e.target.files?.[0] ?? null); e.target.value = ""; }}
          />
        </section>

        <div className="create-caption">
          <Avatar name={profile.displayName} size={38} src={profile.avatarUrl || undefined} />
          <label className="sr-only" htmlFor="caption">Caption</label>
          <textarea
            id="caption" value={caption} onChange={(e) => setCaption(e.target.value)}
            maxLength={500} placeholder="Tulis caption (opsional)..." rows={3}
          />
          <small aria-hidden="true">{caption.length}/500</small>
        </div>

        <div className="create-list">
          <div className="create-row">
            <MapPin size={23} aria-hidden="true" />
            <label htmlFor="spot">Spot</label>
            <span className="create-row-value">
              <select id="spot" value={spotSlug} onChange={(e) => setSpotSlug(e.target.value)}>
                {spots.map((spot) => <option key={spot.id} value={spot.slug}>{spot.name}</option>)}
              </select>
              <CaretRight size={17} aria-hidden="true" />
            </span>
          </div>

          <div className="create-row">
            <Tag size={23} aria-hidden="true" />
            <label htmlFor="category">Kategori</label>
            <span className="create-row-value">
              <select id="category" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                {categories.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
              <CaretRight size={17} aria-hidden="true" />
            </span>
          </div>

          <MusicPicker value={music} onChange={setMusic} />

          <div className="create-row create-row-tag">
            <UserPlus size={23} aria-hidden="true" />
            <label htmlFor="tag-search">Tag orang</label>
            <span className="create-tag-field">
              <input
                id="tag-search" type="search" autoComplete="off" value={tagQuery}
                onChange={(e) => setTagQuery(e.target.value)}
                placeholder="Cari username atau nama"
                aria-label="Cari orang untuk ditag"
              />
              <MagnifyingGlass size={17} aria-hidden="true" />
            </span>
          </div>

          {tagQuery.trim() ? (
            <div className="create-tag-results" role="listbox" aria-label="Hasil pencarian orang">
              {tagResults.length ? tagResults.map((person) => (
                <button
                  key={person.id} type="button" className="tag-result" role="option" aria-selected="false"
                  onClick={() => { setMentions((prev) => [...prev, person.username]); setTagQuery(""); }}
                >
                  <Avatar name={person.displayName} size={36} src={person.avatarUrl || undefined} />
                  <span>
                    <strong className="name-line"><span className="name-text">{person.displayName}</span>{(person.role === "admin" || person.verified) ? <VerifiedBadge size={14} /> : null}</strong>
                    <small>@{person.username}</small>
                  </span>
                </button>
              )) : <p className="tag-empty">Tidak ditemukan. Coba username atau nama lain.</p>}
            </div>
          ) : null}

          {mentions.length ? (
            <div className="create-tag-selected">
              {mentions.map((username) => (
                <button
                  key={username} type="button"
                  onClick={() => setMentions((prev) => prev.filter((u) => u !== username))}
                  aria-label={`Hapus tag @${username}`}
                >
                  @{username} <X size={13} weight="bold" aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {error ? <p className="form-error create-alert" role="alert">{error}</p> : null}
        <p className="create-note">
          {userEmail ? `Login sebagai ${userEmail}.` : "Belum login: kamu sedang memakai mode demo."}
        </p>
      </form>
    </motion.div>
  );
}

export default function CreatePage() {
  return (
    <Suspense fallback={<p className="muted">Memuat form posting...</p>}>
      <CreateInner />
    </Suspense>
  );
}
