"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { BookmarkSimple, GearSix, GridFour, MapPin, ShieldCheck } from "@phosphor-icons/react";
import type { Profile } from "@/lib/data";
import { optimizedMediaUrl } from "@/lib/cloudinary";
import { useStore } from "@/lib/store";
import { Avatar, DemoBanner, EmptyState } from "./ui";
import { ReportButton } from "./report-button";

export function ProfileView({ person, isSelf, initialTab = "posts" }: {
  person: Profile;
  isSelf: boolean;
  initialTab?: "posts" | "saved";
}) {
  const { posts, saved, following, toggleFollow, showToast, spots, isDemoMode } = useStore();
  const [tab, setTab] = useState<"posts" | "saved">(initialTab);

  const ownPosts = posts.filter((p) => p.username === person.username);
  const savedPosts = posts.filter((p) => saved.has(p.id));
  const shown = tab === "posts" ? ownPosts : savedPosts;
  const isFollowing = following.has(person.username);
  const favoriteSpot = spots.find((spot) => spot.slug === person.favoriteSpotSlug);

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
      initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22 }}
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
              <Link href="/profile/edit" className="btn btn-soft">Edit profil</Link>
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
                <Link key={post.id} href={`/post/${encodeURIComponent(post.id)}`} aria-label={`Postingan ${post.category}: ${post.caption}`}>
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

    </motion.div>
  );
}
