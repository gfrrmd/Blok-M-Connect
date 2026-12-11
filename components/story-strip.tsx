"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { CaretLeft, CaretRight, DotsThreeVertical, Heart, MapPin, Plus, SpeakerHigh, SpeakerSlash, Trash, X } from "@phosphor-icons/react";
import type { Story } from "@/lib/data";
import { optimizedMediaUrl } from "@/lib/cloudinary";
import { useStore } from "@/lib/store";
import { Avatar } from "./ui";
import { ReportButton } from "./report-button";
import { MusicLine, useMusic } from "./music";

const STORY_MS = 15000;

function agoLabel(createdAt: number) {
  const minutes = Math.max(0, Math.floor((Date.now() - createdAt) / 60_000));
  if (minutes < 1) return "baru saja";
  if (minutes < 60) return `${minutes} menit yang lalu`;
  const hours = Math.floor(minutes / 60);
  return `${hours} jam yang lalu`;
}

export function StoryStrip() {
  const { stories, viewedStories, profile, spots, likedStories, toggleStoryLike, viewStory, deleteStory } = useStore();
  const [viewer, setViewer] = useState<{ username: string; index: number } | null>(null);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [dragY, setDragY] = useState(0);
  const draggingDownRef = useRef(false);
  const { muted, toggleMute, setStoryTrack } = useMusic();
  // Sisi masuknya story baru (px): swipe kanan -> masuk dari kiri, dan sebaliknya.
  const [entryX, setEntryX] = useState(60);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedRef = useRef(0);
  const swipeRef = useRef<{ id: number; startX: number; startY: number } | null>(null);
  const suppressClickUntilRef = useRef(0);

  const groups = useMemo(() => {
    const map = new Map<string, Story[]>();
    for (const story of stories) {
      const list = map.get(story.username) ?? [];
      list.push(story);
      map.set(story.username, list);
    }
    for (const list of map.values()) list.sort((a, b) => a.createdAt - b.createdAt);
    const all = [...map.entries()].map(([username, list]) => ({
      username,
      displayName: list[0].displayName,
      stories: list,
      allViewed: list.every((s) => viewedStories.has(s.id)),
      demo: list.some((s) => s.demo),
    }));
    // Story sendiri selalu pertama agar menyatu dengan item "Story kamu".
    return all.sort((a, b) => Number(b.username === profile.username) - Number(a.username === profile.username));
  }, [stories, viewedStories, profile.username]);

  const ownGroup = groups.find((g) => g.username === profile.username);
  const otherGroups = groups.filter((g) => g.username !== profile.username);

  const activeGroup = viewer ? groups.find((g) => g.username === viewer.username) : undefined;
  const activeStory = activeGroup && viewer ? activeGroup.stories[viewer.index] : undefined;

  const close = useCallback(() => { setViewer(null); setProgress(0); setPaused(false); setMenuOpen(false); setConfirmDelete(false); setDragY(0); }, []);

  const step = useCallback((dir: 1 | -1, fromX = dir * 60) => {
    setEntryX(fromX);
    setViewer((prev) => {
      if (!prev) return prev;
      const groupIndex = groups.findIndex((g) => g.username === prev.username);
      const group = groups[groupIndex];
      if (!group) return null;
      const nextIndex = prev.index + dir;
      if (nextIndex >= 0 && nextIndex < group.stories.length) return { username: prev.username, index: nextIndex };
      const nextGroup = groups[groupIndex + dir];
      if (!nextGroup) return null;
      return { username: nextGroup.username, index: dir === 1 ? 0 : nextGroup.stories.length - 1 };
    });
    setProgress(0);
  }, [groups]);

  // Swipe antar orang: kiri = orang sebelumnya, kanan = orang berikutnya.
  const goGroup = useCallback((dir: 1 | -1, fromX: number) => {
    setEntryX(fromX);
    setViewer((prev) => {
      if (!prev) return prev;
      const groupIndex = groups.findIndex((g) => g.username === prev.username);
      const nextGroup = groups[groupIndex + dir];
      if (!nextGroup) return prev;
      return { username: nextGroup.username, index: 0 };
    });
    setProgress(0);
  }, [groups]);

  useEffect(() => {
    if (activeStory) viewStory(activeStory);
    // viewStory stabil untuk story yang sama, cukup jalan saat id berubah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStory?.id]);

  // Musik story mengikuti story yang terbuka; berhenti saat viewer ditutup.
  useEffect(() => {
    setStoryTrack(activeStory?.music ?? null);
    return () => setStoryTrack(null);
  }, [activeStory?.id, activeStory?.music, setStoryTrack]);

  // Ganti story: tutup menu dan konfirmasi.
  useEffect(() => {
    setMenuOpen(false);
    setConfirmDelete(false);
  }, [activeStory?.id]);

  useEffect(() => {
    if (!activeStory || paused || menuOpen || confirmDelete) return;
    startedRef.current = Date.now() - progress * STORY_MS;
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startedRef.current;
      const next = elapsed / STORY_MS;
      if (next >= 1) {
        if (timerRef.current) clearInterval(timerRef.current);
        step(1);
      } else {
        setProgress(next);
      }
    }, 50);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
    // progress sengaja tidak jadi dependency agar timer tidak reset tiap tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStory?.id, paused, menuOpen, confirmDelete, step]);

  useEffect(() => {
    if (!viewer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewer, close, step]);

  const spot = activeStory?.spotSlug ? spots.find((s) => s.slug === activeStory.spotSlug) : undefined;
  const isOwn = activeStory?.username === profile.username;
  const isLiked = activeStory ? likedStories.has(activeStory.id) : false;

  return (
    <section className="story-strip" aria-label="Story 24 jam komunitas">
      <div className="story-row">
        <div className="story-item story-own">
          {ownGroup ? (
            <button
              type="button" className="story-own-main"
              onClick={() => { setViewer({ username: ownGroup.username, index: 0 }); setProgress(0); }}
              aria-label="Lihat story kamu"
            >
              <span className="story-ring">
                {ownGroup.stories[0].mediaType === "video" ? (
                  <span className="story-thumb-video"><Avatar name={profile.displayName} size={54} src={profile.avatarUrl ? optimizedMediaUrl(profile.avatarUrl, 200) : undefined} /></span>
                ) : (
                  <Image src={optimizedMediaUrl(ownGroup.stories[0].mediaUrl, 200)} alt="" width={160} height={160} />
                )}
              </span>
              <span className="story-label">Story kamu</span>
            </button>
          ) : (
            <Link href="/story/create" className="story-own-main" aria-label="Buat story kamu">
              <span className="story-add-ring">
                <Avatar name={profile.displayName} size={64} src={profile.avatarUrl ? optimizedMediaUrl(profile.avatarUrl, 200) : undefined} />
              </span>
              <span className="story-label">Story kamu</span>
            </Link>
          )}
          <Link href="/story/create" className="story-plus" aria-label="Tambah story">
            <Plus size={16} weight="bold" aria-hidden="true" />
          </Link>
        </div>
        {otherGroups.map((group) => (
          <button
            key={group.username} type="button" className="story-item"
            onClick={() => { setViewer({ username: group.username, index: 0 }); setProgress(0); }}
            aria-label={`Lihat story ${group.displayName}${group.allViewed ? ", sudah dilihat" : ""}`}
          >
            <span className={group.allViewed ? "story-ring viewed" : "story-ring"}>
              {group.stories[0].mediaType === "video" ? (
                <span className="story-thumb-video"><Avatar name={group.displayName} size={54} /></span>
              ) : (
                <Image src={optimizedMediaUrl(group.stories[0].mediaUrl, 200)} alt="" width={160} height={160} />
              )}
            </span>
            <span className="story-label">@{group.username}</span>
          </button>
        ))}
        {!groups.length ? <p className="muted" style={{ margin: "auto 0" }}>Belum ada story aktif. Jadi yang pertama hari ini.</p> : null}
      </div>

      <AnimatePresence>
        {viewer && activeGroup && activeStory ? (
          <motion.div
            className="story-viewer-backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog" aria-modal="true" aria-label={`Story ${activeStory.displayName}`}
          >
            <motion.div
              className="story-viewer"
              initial={{ opacity: 0, scale: 0.96, y: 18 }}
              animate={{ opacity: 1 - Math.min(dragY / 900, 0.35), scale: 1 - Math.min(dragY / 2400, 0.06), y: dragY }}
              exit={{ opacity: 0, scale: 0.97, y: Math.max(dragY, 12) }}
              transition={dragY > 0 && draggingDownRef.current
                ? { duration: 0 }
                : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onPointerDown={(e) => {
                setPaused(true);
                // Swipe hanya dari area media/tap; tombol like/report/close dan
                // tautan profil/spot tidak ikut memicu swipe.
                const target = e.target as HTMLElement;
                swipeRef.current = target.closest(".story-foot, .story-head, .story-confirm-backdrop")
                  ? null
                  : { id: e.pointerId, startX: e.clientX, startY: e.clientY };
              }}
              onPointerMove={(e) => {
                const swipe = swipeRef.current;
                if (!swipe || swipe.id !== e.pointerId) return;
                const dx = e.clientX - swipe.startX;
                const dy = e.clientY - swipe.startY;
                // Swipe down vertikal dominan: viewer mengikuti jari.
                if (dy > 8 && dy > Math.abs(dx) * 1.2) {
                  draggingDownRef.current = true;
                  setDragY(dy);
                }
              }}
              onPointerUp={(e) => {
                setPaused(false);
                const swipe = swipeRef.current;
                swipeRef.current = null;
                if (!swipe || swipe.id !== e.pointerId) return;
                const dx = e.clientX - swipe.startX;
                const dy = e.clientY - swipe.startY;
                if (draggingDownRef.current) {
                  draggingDownRef.current = false;
                  suppressClickUntilRef.current = Date.now() + 350;
                  if (dy > 110) close();
                  else setDragY(0);
                  return;
                }
                if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
                suppressClickUntilRef.current = Date.now() + 350;
                // Kiri = orang sebelumnya (masuk dari kanan),
                // kanan = orang berikutnya (masuk dari kiri).
                if (dx < 0) goGroup(-1, 60);
                else goGroup(1, -60);
              }}
              onPointerCancel={() => { setPaused(false); swipeRef.current = null; draggingDownRef.current = false; setDragY(0); }}
              onPointerLeave={() => setPaused(false)}
              onClickCapture={(e) => {
                if (Date.now() < suppressClickUntilRef.current) {
                  e.preventDefault();
                  e.stopPropagation();
                }
              }}
            >
              <motion.div
                key={activeStory.id}
                className="story-media-wrap"
                initial={{ opacity: 0, x: entryX }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                {activeStory.mediaType === "video" ? (
                  <video
                    src={activeStory.mediaUrl} autoPlay muted playsInline loop
                    aria-label={activeStory.caption || "Video story"}
                  />
                ) : (
                  <Image
                    src={optimizedMediaUrl(activeStory.mediaUrl, 900)}
                    alt={activeStory.caption || `Story ${activeStory.displayName}`}
                    width={720} height={1280} sizes="(max-width: 640px) 100vw, 430px" priority
                    draggable={false}
                  />
                )}
              </motion.div>
              <div className="story-progress" aria-hidden="true">
                {activeGroup.stories.map((s, i) => (
                  <span key={s.id} className="story-progress-track">
                    <span
                      className="story-progress-fill"
                      style={{ width: i < viewer.index ? "100%" : i === viewer.index ? `${Math.round(progress * 100)}%` : "0%" }}
                    />
                  </span>
                ))}
              </div>
              <header className="story-head">
                <Link href={`/profile/${activeStory.username}`} className="story-author">
                  <Avatar name={activeStory.displayName} size={38} />
                  <span>
                    <strong>{activeStory.displayName}</strong>
                    <small>@{activeStory.username} · {agoLabel(activeStory.createdAt)}{activeStory.demo ? " · contoh" : ""}</small>
                    {activeStory.music ? <MusicLine track={activeStory.music} className="story-music-line" /> : null}
                  </span>
                </Link>
                <button type="button" className="story-icon-btn" onClick={close} aria-label="Tutup story">
                  <X size={22} aria-hidden="true" />
                </button>
              </header>
              <button type="button" className="story-tap story-tap-left" onClick={() => step(-1)} aria-label="Story sebelumnya">
                <CaretLeft size={26} aria-hidden="true" />
              </button>
              <button type="button" className="story-tap story-tap-right" onClick={() => step(1)} aria-label="Story berikutnya">
                <CaretRight size={26} aria-hidden="true" />
              </button>
              <footer className="story-foot">
                {activeStory.caption ? <p>{activeStory.caption}</p> : null}
                {spot ? (
                  <Link href={`/spots/${spot.slug}`} className="story-spot">
                    <MapPin size={16} weight="duotone" aria-hidden="true" /> {spot.name}
                  </Link>
                ) : null}
                <div className="story-actions">
                  <button
                    type="button" className={isLiked ? "story-action liked" : "story-action"}
                    onClick={() => toggleStoryLike(activeStory)} aria-pressed={isLiked}
                    aria-label={isLiked ? "Batalkan suka story" : "Sukai story"}
                  >
                    <Heart size={25} weight={isLiked ? "fill" : "regular"} aria-hidden="true" />
                    <span className="action-count">{activeStory.likes + (isLiked ? 1 : 0)}</span>
                  </button>
                  <span className="spacer" />
                  {activeStory.music ? (
                    <button
                      type="button" className="story-action story-action-icon"
                      onClick={toggleMute} aria-pressed={!muted}
                      aria-label={muted ? "Nyalakan suara musik" : "Bisukan musik"}
                    >
                      {muted
                        ? <SpeakerSlash size={22} weight="fill" aria-hidden="true" />
                        : <SpeakerHigh size={22} weight="fill" aria-hidden="true" />}
                    </button>
                  ) : null}
                  <div className="story-menu">
                    <button
                      type="button" className="story-action story-action-icon"
                      onClick={() => setMenuOpen((v) => !v)}
                      aria-haspopup="menu" aria-expanded={menuOpen}
                      aria-label="Menu story"
                    >
                      <DotsThreeVertical size={24} weight="bold" aria-hidden="true" />
                    </button>
                    <AnimatePresence>
                      {menuOpen ? (
                        <motion.div
                          className="story-menu-pop" role="menu"
                          initial={{ opacity: 0, y: 6, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.98 }}
                          transition={{ duration: 0.16 }}
                        >
                          {isOwn ? (
                            <button
                              type="button" role="menuitem" className="story-menu-item danger"
                              onClick={() => { setMenuOpen(false); setConfirmDelete(true); }}
                            >
                              <Trash size={19} aria-hidden="true" /> Hapus story
                            </button>
                          ) : (
                            <span className="story-menu-report" onClick={() => setMenuOpen(false)}>
                              <ReportButton
                                targetType="story" targetId={activeStory.id}
                                targetLabel={`Story @${activeStory.username}: ${activeStory.caption || "tanpa caption"}`}
                                compact
                              />
                            </span>
                          )}
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                </div>
              </footer>
              <AnimatePresence>
                {confirmDelete ? (
                  <motion.div
                    className="story-confirm-backdrop"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    onClick={() => { if (!deleting) setConfirmDelete(false); }}
                  >
                    <motion.div
                      className="story-confirm" role="alertdialog" aria-modal="true"
                      aria-labelledby="story-delete-title" aria-describedby="story-delete-desc"
                      initial={{ opacity: 0, y: 18, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 12, scale: 0.98 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <h2 id="story-delete-title">Hapus story ini?</h2>
                      <p id="story-delete-desc">Story langsung hilang dan tidak bisa dikembalikan.</p>
                      <div className="story-confirm-actions">
                        <button type="button" className="btn btn-outline" disabled={deleting} onClick={() => setConfirmDelete(false)}>
                          Batal
                        </button>
                        <button
                          type="button" className="btn story-confirm-delete" disabled={deleting}
                          onClick={async () => {
                            setDeleting(true);
                            try {
                              await deleteStory(activeStory);
                              close();
                            } finally {
                              setDeleting(false);
                            }
                          }}
                        >
                          {deleting ? "Menghapus..." : "Hapus"}
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
