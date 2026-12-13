"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, BookmarkSimple, GearSix, GridFour, MapPin, Plus, ShieldCheck } from "@phosphor-icons/react";
import type { Profile } from "@/lib/data";
import { optimizedMediaUrl } from "@/lib/cloudinary";
import { useStore } from "@/lib/store";
import { Avatar, DemoBanner, EmptyState, VerifiedBadge } from "./ui";
import { ReportButton } from "./report-button";
import { StoryViewer } from "./story-viewer";
import { VideoThumbnail } from "./video-media";

export function ProfileView({ person, isSelf, initialTab = "posts" }: {
  person: Profile;
  isSelf: boolean;
  initialTab?: "posts" | "saved";
}) {
  const { posts, saved, following, toggleFollow, showToast, spots, isDemoMode, stories } = useStore();
  const [tab, setTab] = useState<"posts" | "saved">(initialTab);
  const [storyOpen, setStoryOpen] = useState(false);
  const router = useRouter();
  const tabTouch = useRef<{ x: number; y: number; t: number } | null>(null);
  const suppressClickUntil = useRef(0);

  // Swipe kiri/kanan di area grid berpindah tab; area ini ditandai data-no-swipe
  // supaya swipe menu utama di shell tidak ikut memicu.
  const onTabTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) { tabTouch.current = null; return; }
    const t = e.touches[0];
    tabTouch.current = { x: t.clientX, y: t.clientY, t: Date.now() };
  };
  const onTabTouchEnd = (e: React.TouchEvent) => {
    const start = tabTouch.current;
    tabTouch.current = null;
    if (!start || e.changedTouches.length !== 1) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Date.now() - start.t > 800) return;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.35) return;
    suppressClickUntil.current = Date.now() + 350;
    setTab(dx < 0 ? "saved" : "posts");
  };
  const onTabClickCapture = (e: React.MouseEvent) => {
    if (Date.now() < suppressClickUntil.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const ownPosts = posts.filter((p) => p.username === person.username);
  const savedPosts = posts.filter((p) => saved.has(p.id));
  const shown = tab === "posts" ? ownPosts : savedPosts;
  const isFollowing = following.has(person.username);
  const favoriteSpot = spots.find((spot) => spot.slug === person.favoriteSpotSlug);
  const hasActiveStory = stories.some((story) => story.username === person.username);
  const profileAvatar = (
    <span className={hasActiveStory ? "profile-avatar-ring has-story" : "profile-avatar-ring"}>
      <Avatar name={person.displayName} size={84} src={person.avatarUrl ? optimizedMediaUrl(person.avatarUrl, 200) : undefined} />
    </span>
  );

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
        <div className="profile-topbar-side profile-topbar-left">
          {isSelf ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/brand/logo-icon.svg" alt="" aria-hidden="true" className="profile-m-logo" draggable={false} />
          ) : (
            <button
              type="button" className="icon-btn back-icon" aria-label="Kembali"
              onClick={() => { if (window.history.length > 1) router.back(); else router.push("/explore"); }}
            >
              <ArrowLeft size={25} aria-hidden="true" />
            </button>
          )}
          {isSelf && isDemoMode ? <span className="demo-badge">Demo</span> : null}
          {person.demo && !isSelf ? <span className="demo-badge">Contoh</span> : null}
        </div>
        <h1><span className="profile-username-text">{person.username}</span>{person.role === "admin" ? <VerifiedBadge size={17} /> : null}</h1>
        <div className="profile-topbar-side profile-topbar-right">
          {isSelf ? (
            <Link href="/settings" className="icon-btn" aria-label="Pengaturan">
              <GearSix size={25} aria-hidden="true" />
            </Link>
          ) : (
            <ReportButton targetType="profile" targetId={person.id} targetLabel={`Profil @${person.username}`} compact />
          )}
        </div>
      </header>

      <section className="profile-main" aria-label={`Profil ${person.displayName}`}>
        <div className="profile-row">
          <div className="profile-avatar-wrap">
            {hasActiveStory ? (
              <button type="button" className="profile-avatar-btn" onClick={() => setStoryOpen(true)} aria-label={`Lihat story ${person.displayName}`}>
                {profileAvatar}
              </button>
            ) : isSelf ? (
              <Link href="/story/create" className="profile-avatar-btn" aria-label="Buat story kamu">
                {profileAvatar}
              </Link>
            ) : (
              <span className="profile-avatar-btn" aria-hidden="true">{profileAvatar}</span>
            )}
            {isSelf ? (
              <Link href="/story/create" className="profile-story-plus" aria-label="Tambah story">
                <Plus size={17} weight="bold" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
          <div className="profile-stats" aria-label="Statistik profil">
            <div><strong>{ownPosts.length}</strong><span>Postingan</span></div>
            <div><strong>{person.followers + (!isSelf && isFollowing ? 1 : 0)}</strong><span>Followers</span></div>
            <div><strong>{isSelf ? following.size : person.following}</strong><span>Following</span></div>
          </div>
        </div>

        <div className="profile-bio">
          <p className="profile-name">
            <span className="profile-name-text">{person.displayName}</span>
            {person.role === "admin" ? (
              <>
                <VerifiedBadge size={17} />
                <span className="admin-badge"><ShieldCheck size={14} weight="fill" aria-hidden="true" /> Admin</span>
              </>
            ) : null}
          </p>
          {person.badge && person.badge !== "Anak M" ? <p className="muted">{person.badge}</p> : null}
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

      <div
        className="profile-tab-zone" data-no-swipe
        onTouchStart={onTabTouchStart} onTouchEnd={onTabTouchEnd} onClickCapture={onTabClickCapture}
      >
      <div className="profile-tabs" role="tablist" aria-label="Tab profil">
        <button
          type="button" role="tab" aria-selected={tab === "posts"} aria-label="Postingan"
          className={tab === "posts" ? "profile-tab active" : "profile-tab"}
          onClick={() => setTab("posts")}
        >
          <GridFour size={24} weight={tab === "posts" ? "fill" : "regular"} aria-hidden="true" />
          {tab === "posts" ? <motion.span className="profile-tab-indicator" layoutId="profile-tab-indicator" transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }} /> : null}
        </button>
        <button
          type="button" role="tab" aria-selected={tab === "saved"} aria-label="Saved"
          className={tab === "saved" ? "profile-tab active" : "profile-tab"}
          onClick={() => setTab("saved")}
        >
          <BookmarkSimple size={24} weight={tab === "saved" ? "fill" : "regular"} aria-hidden="true" />
          {tab === "saved" ? <motion.span className="profile-tab-indicator" layoutId="profile-tab-indicator" transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }} /> : null}
        </button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab} className="profile-tab-panel"
          initial={{ opacity: 0, x: tab === "posts" ? -16 : 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: tab === "posts" ? 16 : -16 }}
          transition={{ duration: 0.24 }}
        >
          {shown.length ? (
            <div className="profile-grid">
              {shown.map((post) => (
                <Link key={post.id} href={`/post/${encodeURIComponent(post.id)}`} aria-label={`Postingan ${post.category}: ${post.caption}`}>
                  {post.mediaType === "video" ? (
                    <VideoThumbnail
                      src={post.image}
                      alt={post.imageAlt}
                      durationSeconds={post.videoDurationSeconds}
                      trimStartSeconds={post.videoTrimStartSeconds}
                      trimEndSeconds={post.videoTrimEndSeconds}
                      framing={{ focusX: post.videoFocusX, focusY: post.videoFocusY, zoom: post.videoZoom }}
                    />
                  ) : (
                    <Image src={post.image} alt={post.imageAlt} width={480} height={480} sizes="33vw" />
                  )}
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
      </div>

      {storyOpen && hasActiveStory ? <StoryViewer initialUsername={person.username} onClose={() => setStoryOpen(false)} /> : null}
    </motion.div>
  );
}
