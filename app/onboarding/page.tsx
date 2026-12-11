"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle, Compass } from "@phosphor-icons/react";
import { interestOptions } from "@/lib/data";
import { useStore } from "@/lib/store";
import { DemoBanner, PageShell } from "@/components/ui";

export default function OnboardingPage() {
  const router = useRouter();
  const { profile, spots, completeOnboarding, showToast } = useStore();
  const [displayName, setDisplayName] = useState(profile.displayName === "Kamu" ? "" : profile.displayName);
  const [username, setUsername] = useState(profile.username === "kamu" ? "" : profile.username);
  const [bio, setBio] = useState(profile.bio.startsWith("Profil demo") ? "" : profile.bio);
  const [interests, setInterests] = useState<string[]>(profile.interests);
  const [favoriteSpotSlug, setFavoriteSpotSlug] = useState(profile.favoriteSpotSlug);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const toggleInterest = (item: string) =>
    setInterests((prev) => (prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (displayName.trim().length < 2) return setError("Nama tampilan minimal 2 karakter.");
    if (!/^[a-z0-9._]{3,24}$/.test(username.trim().toLowerCase())) return setError("Username 3 sampai 24 karakter, hanya huruf kecil, angka, titik, dan underscore.");
    if (interests.length < 2) return setError("Pilih minimal 2 minat supaya rekomendasi orang dan circle relevan.");
    setBusy(true);
    setError(null);
    await completeOnboarding({
      displayName: displayName.trim(), username: username.trim().toLowerCase(),
      bio: bio.trim() || "Sering main ke Blok M.", interests, favoriteSpotSlug,
    });
    setBusy(false);
    showToast("Profil siap. Ini orang dan circle yang cocok buat kamu.");
    router.push("/people");
  };

  return (
    <div className="login-wrap" style={{ maxWidth: 640 }}>
      <PageShell title="Kenalan dulu, sebentar saja" intro="Pilih minatmu supaya Blok M Connect bisa mengenalkan orang, circle, dan event yang relevan. Di mode demo ini tetap berfungsi dan tersimpan lokal.">
        <DemoBanner />
        <motion.form className="panel" onSubmit={submit} noValidate initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.32 }}>
          <div className="field">
            <label htmlFor="ob-name">Nama tampilan</label>
            <input id="ob-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Nama yang orang kenal" maxLength={60} required />
          </div>
          <div className="field">
            <label htmlFor="ob-username">Username</label>
            <input id="ob-username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="contoh: rani.makan" maxLength={24} required />
          </div>
          <div className="field">
            <label htmlFor="ob-bio">Bio singkat</label>
            <textarea id="ob-bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={180} placeholder="Contoh: kopi susu, thrift, dan gigs kecil." />
          </div>
          <fieldset className="field" style={{ border: 0, padding: 0, margin: "0 0 16px" }}>
            <legend style={{ fontWeight: 800, marginBottom: 9 }}>Minat kamu, pilih minimal 2</legend>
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
          <div className="field">
            <label htmlFor="ob-spot">Spot favorit</label>
            <select id="ob-spot" value={favoriteSpotSlug} onChange={(e) => setFavoriteSpotSlug(e.target.value)}>
              {spots.map((spot) => <option key={spot.id} value={spot.slug}>{spot.name}</option>)}
            </select>
          </div>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button type="submit" className="btn btn-primary full" disabled={busy}>
            <Compass size={20} weight="duotone" aria-hidden="true" />
            {busy ? "Menyimpan..." : "Simpan dan lihat rekomendasi"}
          </button>
        </motion.form>
      </PageShell>
    </div>
  );
}
