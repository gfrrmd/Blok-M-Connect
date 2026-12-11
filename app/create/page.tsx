"use client";

import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ImageSquare, MagnifyingGlass, PaperPlaneTilt, UploadSimple, X } from "@phosphor-icons/react";
import { categories, type Category } from "@/lib/data";
import { validateMediaFile } from "@/lib/cloudinary";
import { useStore } from "@/lib/store";
import { Avatar, DemoBanner, PageShell } from "@/components/ui";
import { ImageCropper } from "@/components/image-cropper";

const fallbackImage = "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=1080&q=80&auto=format&fit=crop";

function CreateInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { spots, createPost, showToast, userEmail, isDemoMode, profiles, profile, isSuspended } = useStore();
  const [caption, setCaption] = useState("");
  const [spotSlug, setSpotSlug] = useState(params.get("spot") ?? "melawai-little-tokyo");
  const [category, setCategory] = useState<Category>("Kuliner");
  const [image, setImage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mentions, setMentions] = useState<string[]>([]);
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
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = (selected: File | null) => {
    if (!selected) return;
    const problem = validateMediaFile(selected, "any");
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    if (selected.type.startsWith("video/")) {
      setFile(selected);
      setImage(URL.createObjectURL(selected));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setCropSrc(String(reader.result));
    reader.readAsDataURL(selected);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (caption.trim().length < 3) {
      setError("Caption minimal 3 karakter.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await createPost({
        caption: caption.trim(), spotSlug, category,
        image: image || fallbackImage, file, mentions, aspectRatio: aspect,
      });
      showToast(userEmail && !isDemoMode ? "Postingan terkirim ke Supabase." : "Postingan demo tersimpan lokal dan muncul di feed.");
      router.push("/profile");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Postingan gagal dikirim. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell title="Posting baru">
      <DemoBanner />
      {isSuspended ? (
        <p className="form-error" role="alert">Akun kamu sedang dibatasi admin, jadi belum bisa posting. Hubungi admin komunitas kalau ini keliru.</p>
      ) : null}
      <form onSubmit={submit} className="create-grid" noValidate>
        <motion.section className="panel" initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }}>
          <div className="field">
            <label htmlFor="post-photo">Foto atau video postingan</label>
            {cropSrc ? (
              <ImageCropper
                src={cropSrc}
                options={[{ label: "1:1", aspect: 1 }, { label: "3:4", aspect: 3 / 4 }, { label: "4:3", aspect: 4 / 3 }, { label: "16:9", aspect: 16 / 9 }]}
                onCancel={() => setCropSrc("")}
                onDone={(cropped, url, a) => { setFile(cropped); setImage(url); setAspect(a); setCropSrc(""); }}
              />
            ) : (
            <div className="preview-box">
              {image ? (
                file?.type.startsWith("video/") ? (
                  <video src={image} controls playsInline aria-label="Preview video yang akan diposting" style={{ width: "100%", maxHeight: 460, borderRadius: 14 }} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt="Preview foto yang akan diposting" width={800} height={600} style={{ aspectRatio: aspect }} />
                )
              ) : (
                <div>
                  <ImageSquare size={52} weight="duotone" color="#F25C05" aria-hidden="true" />
                  <p><strong>Belum ada media dipilih.</strong></p>
                  <p className="muted">Foto dipotong 1:1, 3:4, 4:3, atau 16:9.</p>
                </div>
              )}
            </div>
            )}
            <input
              ref={fileRef} id="post-photo" type="file" accept="image/*,video/*" className="sr-only"
              onChange={(e) => onFile(e.target.files?.[0] ?? null)}
            />
            <button type="button" className="btn btn-outline" onClick={() => fileRef.current?.click()}>
              <UploadSimple size={20} aria-hidden="true" /> Pilih foto atau video
            </button>
          </div>
        </motion.section>

        <motion.section className="panel" initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, delay: 0.06 }}>
          <div className="field">
            <label htmlFor="caption">Caption</label>
            <textarea id="caption" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={500} placeholder="Tulis caption..." required />
            <small className="muted">{caption.length}/500 karakter</small>
          </div>
          <div className="field">
            <label htmlFor="spot">Spot</label>
            <select id="spot" value={spotSlug} onChange={(e) => setSpotSlug(e.target.value)}>
              {spots.map((spot) => <option key={spot.id} value={spot.slug}>{spot.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="category">Kategori</label>
            <select id="category" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="tag-search">Tag orang</label>
            <div className="tag-search">
              <MagnifyingGlass size={18} aria-hidden="true" />
              <input
                id="tag-search" type="search" autoComplete="off" value={tagQuery}
                onChange={(e) => setTagQuery(e.target.value)}
                placeholder="Cari username atau nama..."
                aria-label="Cari orang untuk ditag"
              />
              {tagQuery.trim() ? (
                <div className="tag-results" role="listbox" aria-label="Hasil pencarian orang">
                  {tagResults.length ? tagResults.map((person) => (
                    <button
                      key={person.id} type="button" className="tag-result" role="option" aria-selected="false"
                      onClick={() => { setMentions((prev) => [...prev, person.username]); setTagQuery(""); }}
                    >
                      <Avatar name={person.displayName} size={36} src={person.avatarUrl || undefined} />
                      <span>
                        <strong>{person.displayName}</strong>
                        <small>@{person.username}</small>
                      </span>
                    </button>
                  )) : <p className="tag-empty">Tidak ditemukan. Coba username atau nama lain.</p>}
                </div>
              ) : null}
            </div>
            {mentions.length ? (
              <div className="tag-selected">
                {mentions.map((username) => (
                  <button
                    key={username} type="button" className="chip active"
                    onClick={() => setMentions((prev) => prev.filter((u) => u !== username))}
                    aria-label={`Hapus tag @${username}`}
                  >
                    @{username} <X size={13} weight="bold" aria-hidden="true" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button type="submit" className="btn btn-primary full" disabled={submitting || isSuspended}>
            <PaperPlaneTilt size={20} weight="fill" aria-hidden="true" />
            {submitting ? "Mengirim..." : "Posting sekarang"}
          </button>
          <p className="muted" style={{ marginBottom: 0 }}>
            {userEmail ? `Login sebagai ${userEmail}.` : "Belum login: postingan tersimpan lokal sebagai demo."}
          </p>
        </motion.section>
      </form>
    </PageShell>
  );
}

export default function CreatePage() {
  return (
    <Suspense fallback={<p className="muted">Memuat form posting...</p>}>
      <CreateInner />
    </Suspense>
  );
}
