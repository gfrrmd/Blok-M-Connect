"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { BookmarkSimple, GearSix, GridFour, MapPin, ShieldCheck, Trash, UploadSimple } from "@phosphor-icons/react";
import type { Profile } from "@/lib/data";
import { optimizedMediaUrl, validateMediaFile } from "@/lib/cloudinary";
import { useStore } from "@/lib/store";
import { Avatar, DemoBanner, EmptyState } from "./ui";
import { ReportButton } from "./report-button";
import { ImageCropper } from "./image-cropper";

export function ProfileView({ person, isSelf, initialTab = "posts", initialEditing = false }: {
  person: Profile;
  isSelf: boolean;
  initialTab?: "posts" | "saved";
  initialEditing?: boolean;
}) {
  const { posts, saved, following, toggleFollow, updateProfile, showToast, spots, uploadAvatar, deleteOwnPost, isDemoMode } = useStore();
  const [tab, setTab] = useState<"posts" | "saved">(initialTab);
  const [editing, setEditing] = useState(initialEditing);
  const [displayName, setDisplayName] = useState(person.displayName);
  const [username, setUsername] = useState(person.username);
  const [bio, setBio] = useState(person.bio);
  const [error, setError] = useState<string | null>(null);
  const [avatarCropSrc, setAvatarCropSrc] = useState("");

  const ownPosts = posts.filter((p) => p.username === person.username);
  const savedPosts = posts.filter((p) => saved.has(p.id));
  const shown = tab === "posts" ? ownPosts : savedPosts;
  const isFollowing = following.has(person.username);
  const favoriteSpot = spots.find((spot) => spot.slug === person.favoriteSpotSlug);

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

  const shareProfile = async () => {
    const url = `${window.location.origin}/profile/${person.username}`;
    try {
      if (navigator.share) await navigator.share({ title: `Blok M Connect · @${person.username}`, url });
      else {
        await navigator.clipboard.writeText(url);
        showToast("Link profil tersalin.");
      }
    } catch {
      showToast("Share dibatalkan.");
    }
  };

  return (
    <motion.div
      className="profile-wrap"
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}
    >
      <DemoBanner />
      <header className="profile-topbar">
        <h1>{person.username}</h1>
        {isSelf && isDemoMode ? <span className="demo-badge">Demo</span> : null}
        {person.demo && !isSelf ? <span className="demo-badge">Contoh</span> : null}
        {person.role === "admin" ? (
          <span className="admin-badge"><ShieldCheck size={16} weight="fill" aria-hidden="true" /> Admin</span>
        ) : null}
        <span className="spacer" />
        {isSelf ? (
          <Link href="/settings" className="icon-btn" aria-label="Pengaturan">
            <GearSix size={25} aria-hidden="true" />
          </Link>
        ) : (
          <ReportButton targetType="profile" targetId={person.id} targetLabel={`Profil @${person.username}`} compact />
        )}
      </header>

      <section className="profile-main" aria-label={`Profil ${person.displayName}`}>
        <div className="profile-row">
          <Avatar name={person.displayName} size={84} src={person.avatarUrl ? optimizedMediaUrl(person.avatarUrl, 200) : undefined} />
          <div className="profile-stats" aria-label="Statistik profil">
            <div><strong>{ownPosts.length}</strong><span>Postingan</span></div>
            <div><strong>{person.followers + (!isSelf && isFollowing ? 1 : 0)}</strong><span>Followers</span></div>
            <div><strong>{isSelf ? following.size : person.following}</strong><span>Following</span></div>
          </div>
        </div>

        <div className="profile-bio">
          <p className="profile-name">{person.displayName}</p>
          {person.badge ? <p className="muted">{person.badge}</p> : null}
          {person.bio ? <p>{person.bio}</p> : null}
          {favoriteSpot ? (
            <p>
              <Link href={`/spots/${favoriteSpot.slug}`} className="spot-tag">
                <MapPin size={16} weight="duotone" aria-hidden="true" /> {favoriteSpot.name}
              </Link>
            </p>
          ) : null}
          {person.interests.length ? (
            <div className="tag-row" aria-label="Minat">
              {person.interests.map((item) => <span className="tag" key={item}>{item}</span>)}
            </div>
          ) : null}
        </div>

        {person.status === "suspended" ? (
          <p className="form-error" role="alert" style={{ marginTop: 12 }}>Akun ini sedang dibatasi admin dan tidak bisa posting atau berkomentar.</p>
        ) : null}

        <div className="profile-actions">
          {isSelf ? (
            <>
              <button type="button" className="btn btn-soft" onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
                {editing ? "Tutup edit" : "Edit profil"}
              </button>
              <button type="button" className="btn btn-soft" onClick={shareProfile}>Bagikan profil</button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={isFollowing ? "btn btn-soft" : "btn btn-primary"}
                onClick={() => toggleFollow(person.username)}
                aria-pressed={isFollowing}
              >
                {isFollowing ? "Diikuti" : "Ikuti"}
              </button>
              <button type="button" className="btn btn-soft" onClick={shareProfile}>Bagikan profil</button>
            </>
          )}
        </div>

        <AnimatePresence initial={false}>
          {isSelf && editing ? (
            <motion.form
              className="profile-edit-form"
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
                    const reader = new FileReader();
                    reader.onload = () => setAvatarCropSrc(String(reader.result));
                    reader.readAsDataURL(file);
                  }}
                />
                <label htmlFor="avatar-photo" className="btn btn-outline" style={{ cursor: "pointer" }}>
                  <UploadSimple size={19} aria-hidden="true" /> Ganti foto profil
                </label>
                <small className="muted">Foto dipotong 1:1.</small>
                {avatarCropSrc ? (
                  <ImageCropper
                    src={avatarCropSrc}
                    options={[{ label: "1:1", aspect: 1 }]}
                    onCancel={() => setAvatarCropSrc("")}
                    onDone={async (cropped) => {
                      setAvatarCropSrc("");
                      try { await uploadAvatar(cropped); } catch (err) { setError(err instanceof Error ? err.message : "Foto profil gagal diupload."); }
                    }}
                  />
                ) : null}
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

      <div className="profile-tabs" role="tablist" aria-label="Tab profil">
        <button
          type="button" role="tab" aria-selected={tab === "posts"} aria-label="Postingan"
          className={tab === "posts" ? "profile-tab active" : "profile-tab"}
          onClick={() => setTab("posts")}
        >
          <GridFour size={24} weight={tab === "posts" ? "fill" : "regular"} aria-hidden="true" />
        </button>
        <button
          type="button" role="tab" aria-selected={tab === "saved"} aria-label="Saved"
          className={tab === "saved" ? "profile-tab active" : "profile-tab"}
          onClick={() => setTab("saved")}
        >
          <BookmarkSimple size={24} weight={tab === "saved" ? "fill" : "regular"} aria-hidden="true" />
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
            <EmptyState title="Belum ada postingan" text={isSelf ? "Bagikan momen Blok M pertamamu." : "Orang ini belum posting apa-apa."} href={isSelf ? "/create" : "/explore"} action={isSelf ? "Buat postingan" : "Lihat Explore"} />
          ) : (
            <EmptyState title="Saved masih kosong" text="Tekan ikon bookmark di postingan yang mau kamu simpan." href="/explore" action="Cari postingan" />
          )}
        </motion.div>
      </AnimatePresence>

      {isSelf && ownPosts.length ? (
        <section className="profile-manage" aria-label="Kelola postingan sendiri">
          <h2>Kelola postinganmu</h2>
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
