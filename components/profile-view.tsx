"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { BookmarkSimple, GridFour, PencilSimple, ShieldCheck, Trash, UploadSimple } from "@phosphor-icons/react";
import type { Profile } from "@/lib/data";
import { optimizedMediaUrl, validateMediaFile } from "@/lib/cloudinary";
import { useStore } from "@/lib/store";
import { Avatar, DemoBanner, EmptyState } from "./ui";
import { ReportButton } from "./report-button";

export function ProfileView({ person, isSelf }: { person: Profile; isSelf: boolean }) {
  const { posts, saved, following, toggleFollow, updateProfile, showToast, spots, uploadAvatar, deleteOwnPost } = useStore();
  const [tab, setTab] = useState<"posts" | "saved">("posts");
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(person.displayName);
  const [username, setUsername] = useState(person.username);
  const [bio, setBio] = useState(person.bio);
  const [error, setError] = useState<string | null>(null);

  const ownPosts = posts.filter((p) => p.username === person.username);
  const savedPosts = posts.filter((p) => saved.has(p.id));
  const shown = tab === "posts" ? ownPosts : savedPosts;
  const isFollowing = following.has(person.username);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[a-z0-9._]{3,24}$/.test(username.trim().toLowerCase())) {
      setError("Username 3 sampai 24 karakter, hanya huruf kecil, angka, titik, dan underscore.");
      return;
    }
    if (displayName.trim().length < 2) {
      setError("Nama tampilan minimal 2 karakter.");
      return;
    }
    await updateProfile({ displayName: displayName.trim(), username: username.trim().toLowerCase(), bio: bio.trim() });
    setEditing(false);
    setError(null);
    showToast("Profil tersimpan.");
  };

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.32 }}>
      <DemoBanner />
      <section className="profile-head" aria-label={`Profil ${person.displayName}`}>
        <div className="profile-top">
          <Avatar name={person.displayName} size={82} src={person.avatarUrl ? optimizedMediaUrl(person.avatarUrl, 200) : undefined} />
          <div>
            <h1>{person.displayName}</h1>
            <p>
              @{person.username} · {person.badge}{person.demo ? " · akun contoh" : ""}
              {person.role === "admin" ? <> · <span className="admin-badge"><ShieldCheck size={15} weight="fill" aria-hidden="true" /> Admin</span></> : null}
            </p>
          </div>
        </div>
        {person.status === "suspended" ? (
          <p className="form-error" role="alert">Akun ini sedang dibatasi admin dan tidak bisa posting atau berkomentar.</p>
        ) : null}
        <p style={{ margin: 0 }}>{person.bio || "Belum ada bio. Tulis spot favoritmu saja."}</p>
        {person.interests.length ? <div className="tag-row" aria-label="Minat">{person.interests.map((item) => <span className="tag" key={item}>{item}</span>)}</div> : null}
        {spots.find((spot) => spot.slug === person.favoriteSpotSlug) ? (
          <p className="meta-line">Spot favorit: <Link href={`/spots/${person.favoriteSpotSlug}`} style={{ fontWeight: 850, color: "var(--orange-deep)" }}>{spots.find((spot) => spot.slug === person.favoriteSpotSlug)?.name}</Link></p>
        ) : null}
        <div className="profile-stats" aria-label="Statistik profil">
          <div><strong>{ownPosts.length}</strong><span>Postingan</span></div>
          <div><strong>{person.followers + (!isSelf && isFollowing ? 1 : 0)}</strong><span>Followers{person.demo ? " (contoh)" : ""}</span></div>
          <div><strong>{isSelf ? following.size : person.following}</strong><span>Following{person.demo && !isSelf ? " (contoh)" : ""}</span></div>
        </div>
        {isSelf ? (
          <button type="button" className="btn btn-outline" onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
            <PencilSimple size={19} aria-hidden="true" /> {editing ? "Tutup edit profil" : "Edit profil"}
          </button>
        ) : (
          <div className="card-actions" style={{ marginTop: 0, paddingTop: 0 }}>
            <button type="button" className={isFollowing ? "btn btn-outline" : "btn btn-primary"} onClick={() => toggleFollow(person.username)} aria-pressed={isFollowing}>
              {isFollowing ? "Diikuti" : `Ikuti @${person.username}`}
            </button>
            <ReportButton targetType="profile" targetId={person.id} targetLabel={`Profil @${person.username}`} />
          </div>
        )}

        <AnimatePresence initial={false}>
          {isSelf && editing ? (
            <motion.form
              onSubmit={saveProfile}
              initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28 }} style={{ overflow: "hidden" }}
            >
              <div className="field">
                <label htmlFor="avatar-photo">Foto profil</label>
                <input
                  id="avatar-photo" type="file" accept="image/*" className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const problem = validateMediaFile(file, "image");
                    if (problem) { setError(problem); return; }
                    try { await uploadAvatar(file); } catch (err) { setError(err instanceof Error ? err.message : "Foto profil gagal diupload."); }
                  }}
                />
                <label htmlFor="avatar-photo" className="btn btn-outline" style={{ cursor: "pointer" }}>
                  <UploadSimple size={19} aria-hidden="true" /> Ganti foto profil
                </label>
                <small className="muted">Foto maks 10 MB. Bila Cloudinary tersambung, foto disimpan di sana, bukan di Supabase.</small>
              </div>
              <div className="field">
                <label htmlFor="display-name">Nama tampilan</label>
                <input id="display-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={60} required />
              </div>
              <div className="field">
                <label htmlFor="username">Username</label>
                <input id="username" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={24} required />
              </div>
              <div className="field">
                <label htmlFor="bio">Bio</label>
                <textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={180} />
              </div>
              {error ? <p className="form-error" role="alert">{error}</p> : null}
              <button type="submit" className="btn btn-primary">Simpan profil</button>
            </motion.form>
          ) : null}
        </AnimatePresence>
      </section>

      <div className="tabs" role="tablist" aria-label="Tab profil">
        <button type="button" role="tab" aria-selected={tab === "posts"} className="tab-btn" onClick={() => setTab("posts")}>
          {tab === "posts" ? <motion.span className="tab-pill" layoutId="profile-tab" transition={{ type: "spring", stiffness: 420, damping: 34 }} /> : null}
          <GridFour size={20} weight={tab === "posts" ? "fill" : "regular"} aria-hidden="true" /><span>Postingan</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === "saved"} className="tab-btn" onClick={() => setTab("saved")}>
          {tab === "saved" ? <motion.span className="tab-pill" layoutId="profile-tab" transition={{ type: "spring", stiffness: 420, damping: 34 }} /> : null}
          <BookmarkSimple size={20} weight={tab === "saved" ? "fill" : "regular"} aria-hidden="true" /><span>Saved</span>
        </button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, x: tab === "posts" ? -16 : 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: tab === "posts" ? 16 : -16 }}
          transition={{ duration: 0.24 }}
        >
          {shown.length ? (
            <div className="profile-grid">
              {shown.map((post) => (
                <Link key={post.id} href={`/spots/${post.spotSlug}`} aria-label={`Postingan ${post.category}: ${post.caption}`}>
                  <Image src={post.image} alt={post.imageAlt} width={480} height={480} sizes="33vw" />
                </Link>
              ))}
            </div>
          ) : tab === "posts" ? (
            <EmptyState title="Belum ada postingan" text={isSelf ? "Feed kamu menunggu cerita pertama dari Blok M." : "Orang ini belum posting apa-apa."} href={isSelf ? "/create" : "/explore"} action={isSelf ? "Buat postingan" : "Lihat Explore"} />
          ) : (
            <EmptyState title="Saved masih kosong" text="Tekan ikon bookmark di postingan yang mau kamu simpan buat rute berikutnya." href="/explore" action="Cari postingan" />
          )}
        </motion.div>
      </AnimatePresence>

      {isSelf && ownPosts.length ? (
        <section aria-label="Kelola postingan sendiri" style={{ marginTop: 22 }}>
          <h2 style={{ fontSize: "1.05rem" }}>Kelola postinganmu</h2>
          <div className="admin-list">
            {ownPosts.map((post) => (
              <div key={post.id} className="admin-row">
                <p style={{ margin: 0, flex: 1 }}>{post.caption}</p>
                <button
                  type="button" className="btn btn-outline btn-small"
                  onClick={() => { if (window.confirm("Hapus postingan ini? File medianya juga dihapus dari Cloudinary.")) void deleteOwnPost(post); }}
                >
                  <Trash size={17} aria-hidden="true" /> Hapus
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </motion.div>
  );
}
