"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle, UploadSimple } from "@phosphor-icons/react";
import { interestOptions } from "@/lib/data";
import { optimizedMediaUrl, validateMediaFile } from "@/lib/cloudinary";
import { useStore } from "@/lib/store";
import { Avatar, DemoBanner, FeedSkeleton } from "@/components/ui";
import { ImageCropper } from "@/components/image-cropper";

function EditProfileForm() {
  const router = useRouter();
  const { profile, spots, updateProfile, uploadAvatar, showToast } = useStore();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [interests, setInterests] = useState<string[]>(profile.interests);
  const [favoriteSpotSlug, setFavoriteSpotSlug] = useState(profile.favoriteSpotSlug);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [avatarCropSrc, setAvatarCropSrc] = useState("");

  const toggleInterest = (item: string) =>
    setInterests((prev) => (prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]));

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (displayName.trim().length < 2) {
      setError("Nama tampilan minimal 2 karakter.");
      return;
    }
    if (!/^[a-z0-9._]{3,24}$/.test(username.trim().toLowerCase())) {
      setError("Username 3 sampai 24 karakter, hanya huruf kecil, angka, titik, dan underscore.");
      return;
    }
    if (interests.length < 2) {
      setError("Pilih minimal 2 minat supaya rekomendasi orang dan circle relevan.");
      return;
    }
    setBusy(true);
    setError(null);
    await updateProfile({
      displayName: displayName.trim(),
      username: username.trim().toLowerCase(),
      bio: bio.trim(),
      interests,
      favoriteSpotSlug,
    });
    setBusy(false);
    showToast("Profil tersimpan.");
    router.push("/profile");
  };

  return (
    <motion.div
      className="settings-wrap edit-profile-wrap"
      initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22 }}
    >
      <header className="edit-profile-topbar">
        <Link href="/profile" className="edit-profile-back" aria-label="Kembali ke profil">
          <ArrowLeft size={24} aria-hidden="true" />
        </Link>
        <h1>Edit profil</h1>
        <button type="submit" form="edit-profile-form" className="edit-profile-save" disabled={busy}>
          {busy ? "Menyimpan..." : "Simpan"}
        </button>
      </header>

      <DemoBanner />

      <form id="edit-profile-form" className="edit-profile-form" onSubmit={saveProfile} noValidate>
        <div className="edit-field edit-field-avatar">
          <label htmlFor="avatar-photo">Foto profil</label>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Avatar name={profile.displayName} size={72} src={profile.avatarUrl ? optimizedMediaUrl(profile.avatarUrl, 200) : undefined} />
            <div style={{ display: "grid", gap: 6, justifyItems: "start" }}>
              <input
                id="avatar-photo" type="file" accept="image/*" className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const problem = validateMediaFile(file, "image");
                  if (problem) { setError(problem); return; }
                  const reader = new FileReader();
                  reader.onload = () => setAvatarCropSrc(String(reader.result));
                  reader.readAsDataURL(file);
                }}
              />
              <label htmlFor="avatar-photo" className="edit-photo-button" style={{ cursor: "pointer" }}>
                <UploadSimple size={19} aria-hidden="true" /> Ganti foto
              </label>
              <small className="muted">Foto dipotong 1:1.</small>
            </div>
          </div>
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

        <div className="edit-field">
          <label htmlFor="display-name">Nama tampilan</label>
          <input id="display-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={60} required />
        </div>
        <div className="edit-field">
          <label htmlFor="username">Username</label>
          <input id="username" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={24} required />
        </div>
        <div className="edit-field">
          <label htmlFor="bio">Bio</label>
          <textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={180} />
        </div>

        <fieldset className="edit-field edit-field-interests">
          <legend>Minat kamu, pilih minimal 2</legend>
          <div className="chip-row" style={{ flexWrap: "wrap", overflow: "visible" }}>
            {interestOptions.map((item) => {
              const active = interests.includes(item);
              return (
                <motion.button key={item} type="button" whileTap={{ scale: 0.94 }} className={active ? "chip active" : "chip"} onClick={() => toggleInterest(item)} aria-pressed={active}>
                  {active ? <CheckCircle size={17} weight="fill" aria-hidden="true" style={{ verticalAlign: "-3px", marginRight: 5 }} /> : null}
                  {item}
                </motion.button>
              );
            })}
          </div>
        </fieldset>

        <div className="edit-field">
          <label htmlFor="favorite-spot">Spot favorit</label>
          <select id="favorite-spot" value={favoriteSpotSlug} onChange={(e) => setFavoriteSpotSlug(e.target.value)}>
            {spots.map((spot) => <option key={spot.id} value={spot.slug}>{spot.name}</option>)}
          </select>
        </div>

        {error ? <p className="form-error edit-profile-error" role="alert">{error}</p> : null}
      </form>
    </motion.div>
  );
}

export default function EditProfilePage() {
  const { ready, profile } = useStore();
  if (!ready) return <FeedSkeleton />;
  return <EditProfileForm key={profile.id} />;
}
