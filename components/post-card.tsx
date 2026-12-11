"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { BookmarkSimple, ChatCircle, DotsThreeVertical, Heart, MapPin, PaperPlaneTilt, ShareNetwork, SpeakerHigh, SpeakerSlash, Trash } from "@phosphor-icons/react";
import type { Post } from "@/lib/data";
import { optimizedMediaUrl } from "@/lib/cloudinary";
import { useStore } from "@/lib/store";
import { Avatar } from "./ui";
import { ReportButton } from "./report-button";
import { useConfirm } from "./confirm-dialog";
import { MusicLine, useMusic } from "./music";
import { videoFramingStyle } from "@/lib/video";
import { useVideoSegment } from "./video-media";

export function PostCard({ post, index = 0, onDeleted }: { post: Post; index?: number; onDeleted?: () => void }) {
  const { liked, saved, toggleLike, toggleSave, addComment, spots, showToast, isSuspended, profile, profiles, deleteOwnPost } = useStore();
  const confirm = useConfirm();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const {
    muted, toggleMute, registerCandidate, unregisterCandidate,
    registerVideoCandidate, unregisterVideoCandidate,
  } = useMusic();
  const [commentOpen, setCommentOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [burst, setBurst] = useState(0);
  const [bigHeart, setBigHeart] = useState(0);
  const [heartPos, setHeartPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastDoubleLikeRef = useRef(0);
  const isLiked = liked.has(post.id);
  const isSaved = saved.has(post.id);
  const spot = spots.find((s) => s.slug === post.spotSlug);
  useVideoSegment(videoRef, post.videoTrimStartSeconds, post.videoTrimEndSeconds);
  const isOwn = post.username === profile.username;
  const authorAvatarUrl = isOwn ? profile.avatarUrl : profiles.find((person) => person.username === post.username)?.avatarUrl;

  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  // Musik dan video autoplay mengikuti postingan yang paling terlihat.
  // Arbiter global memastikan hanya satu video aktif dan satu sumber bersuara.
  useEffect(() => {
    const el = mediaRef.current;
    if (!el || (!post.music && post.mediaType !== "video")) return;
    const musicKey = `post-${post.id}`;
    const videoKey = `post-video-${post.id}`;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const ratio = entry.isIntersecting ? entry.intersectionRatio : 0;
          if (post.music) registerCandidate(musicKey, post.music, ratio);
          if (post.mediaType === "video" && videoRef.current) {
            registerVideoCandidate(videoKey, videoRef.current, ratio);
          }
        }
      },
      { threshold: [0, 0.25, 0.5, 0.6, 0.75, 0.9, 1] },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      unregisterCandidate(musicKey);
      unregisterVideoCandidate(videoKey);
    };
  }, [
    post.id, post.music, post.mediaType, registerCandidate, unregisterCandidate,
    registerVideoCandidate, unregisterVideoCandidate,
  ]);

  const onDelete = () => {
    setMenuOpen(false);
    confirm({
      title: "Hapus postingan ini?",
      description: "Postingan akan dihapus permanen dan tidak bisa dikembalikan.",
      confirmLabel: "Hapus",
      loadingLabel: "Menghapus...",
      icon: "trash",
      onConfirm: async () => {
        await deleteOwnPost(post);
        onDeleted?.();
      },
    });
  };

  const onLike = () => {
    if (!isLiked) setBurst((b) => b + 1);
    toggleLike(post);
  };

  // Double tap ala Instagram: hanya memberi like, tidak pernah unlike.
  const onDoubleTapLike = (e?: { clientX: number; clientY: number; currentTarget: Element }) => {
    const now = Date.now();
    if (now - lastDoubleLikeRef.current < 450) return;
    lastDoubleLikeRef.current = now;
    if (e) {
      // Hati muncul di posisi tap kedua, dijaga tidak keluar batas foto.
      const rect = e.currentTarget.getBoundingClientRect();
      const margin = 52;
      setHeartPos({
        x: Math.min(Math.max(e.clientX - rect.left, margin), Math.max(rect.width - margin, margin)),
        y: Math.min(Math.max(e.clientY - rect.top, margin), Math.max(rect.height - margin, margin)),
      });
    }
    setBigHeart((b) => b + 1);
    if (!isLiked) {
      setBurst((b) => b + 1);
      toggleLike(post);
    }
  };

  const onMediaPointerDown = (e: React.PointerEvent) => {
    downPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const onMediaPointerUp = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return; // desktop lewat onDoubleClick
    const down = downPosRef.current;
    downPosRef.current = null;
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) return; // gerakan scroll
    const now = Date.now();
    const last = lastTapRef.current;
    if (last && now - last.time < 320 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 48) {
      lastTapRef.current = null;
      onDoubleTapLike(e);
    } else {
      lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };
    }
  };

  const onShare = async () => {
    const url = `${window.location.origin}/post/${encodeURIComponent(post.id)}`;
    try {
      if (navigator.share) await navigator.share({ title: "Blok M Connect", text: post.caption || "Lihat postingan ini di Blok M Connect", url });
      else {
        await navigator.clipboard.writeText(url);
        showToast("Link postingan tersalin.");
      }
    } catch {
      showToast("Share dibatalkan.");
    }
  };

  const submitComment = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    addComment(post.id, text);
    setDraft("");
    showToast("Komentar terkirim.");
  };

  return (
    <motion.article
      className="post-card"
      initial={{ opacity: 0, x: 18 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.25, delay: Math.min(index, 4) * 0.04, ease: [0.22, 1, 0.36, 1] }}
    >
      <header className="post-head">
        <Link href={`/profile/${post.username}`} className="post-author">
          <Avatar name={post.displayName} size={34} src={authorAvatarUrl ? optimizedMediaUrl(authorAvatarUrl, 160) : undefined} />
          <span>
            <strong>{post.displayName}</strong>
            {post.music ? <MusicLine track={post.music} /> : <small>@{post.username} · {post.timeLabel}</small>}
          </span>
        </Link>
        {post.demo ? <span className="demo-label">Contoh</span> : null}
        <div className="post-menu" ref={menuRef}>
          <button
            type="button"
            className="icon-btn post-menu-btn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Menu postingan"
          >
            <DotsThreeVertical size={22} weight="bold" aria-hidden="true" />
          </button>
          <AnimatePresence>
            {menuOpen ? (
              <motion.div
                className="post-menu-pop"
                role="menu"
                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.16 }}
              >
                {isOwn ? (
                  <button type="button" role="menuitem" className="post-menu-item danger" onClick={onDelete}>
                    <Trash size={18} aria-hidden="true" /> Hapus postingan
                  </button>
                ) : (
                  <ReportButton targetType="post" targetId={post.id} targetLabel={`Postingan @${post.username}: ${post.caption.slice(0, 70)}`} compact />
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </header>

      <div
        ref={mediaRef}
        className="post-media"
        style={{ aspectRatio: post.aspectRatio ?? 3 / 4 }}
        onDoubleClick={onDoubleTapLike}
        onPointerDown={onMediaPointerDown}
        onPointerUp={onMediaPointerUp}
      >
        {post.mediaType === "video" ? (
          <video
            ref={videoRef}
            src={post.image}
            autoPlay
            muted={muted}
            playsInline
            preload="auto"
            draggable={false}
            style={videoFramingStyle({
              focusX: post.videoFocusX,
              focusY: post.videoFocusY,
              zoom: post.videoZoom,
            })}
            aria-label={post.imageAlt}
          />
        ) : (
          <Image src={optimizedMediaUrl(post.image, 900)} alt={post.imageAlt} width={1080} height={810} sizes="(max-width: 760px) 100vw, 620px" draggable={false} />
        )}
        <AnimatePresence>
          {bigHeart > 0 ? (
            <motion.span
              key={bigHeart}
              className="post-big-heart"
              style={{ left: heartPos.x, top: heartPos.y }}
              initial={{ scale: 0.3, opacity: 0, rotate: -8 }}
              animate={{ scale: [0.3, 1.15, 0.95, 1], opacity: [0, 1, 1, 0], rotate: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.85, times: [0, 0.3, 0.55, 1], ease: "easeOut" }}
              onAnimationComplete={() => setBigHeart(0)}
              aria-hidden="true"
            >
              <Heart size={96} weight="fill" aria-hidden="true" />
            </motion.span>
          ) : null}
        </AnimatePresence>
        <span className="post-category">{post.category}</span>
        {post.music || post.mediaType === "video" ? (
          <button
            type="button"
            className="post-mute-btn"
            onClick={(e) => { e.stopPropagation(); toggleMute(); }}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            aria-pressed={!muted}
            aria-label={muted ? "Nyalakan suara" : "Bisukan suara"}
          >
            {muted
              ? <SpeakerSlash size={18} weight="fill" aria-hidden="true" />
              : <SpeakerHigh size={18} weight="fill" aria-hidden="true" />}
          </button>
        ) : null}
      </div>

      <div className="post-actions">
        <button type="button" className={isLiked ? "action-btn liked" : "action-btn"} onClick={onLike} aria-pressed={isLiked} aria-label={isLiked ? "Batalkan suka" : "Sukai postingan"}>
          <span className="heart-wrap">
            <motion.span key={burst} initial={{ scale: 1 }} animate={burst ? { scale: [1, 1.45, 0.92, 1] } : { scale: 1 }} transition={{ duration: 0.42 }}>
              <Heart size={25} weight={isLiked ? "fill" : "regular"} aria-hidden="true" />
            </motion.span>
            <AnimatePresence>
              {burst > 0 && isLiked ? (
                <motion.span key={`ring-${burst}`} className="heart-ring" initial={{ scale: 0.4, opacity: 0.9 }} animate={{ scale: 1.9, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} />
              ) : null}
            </AnimatePresence>
          </span>
          <span className="action-count">{post.likes + (isLiked ? 1 : 0)}</span>
        </button>
        <button type="button" className="action-btn" onClick={() => setCommentOpen((v) => !v)} aria-expanded={commentOpen} aria-label="Lihat dan tulis komentar">
          <ChatCircle size={25} weight={commentOpen ? "fill" : "regular"} aria-hidden="true" />
          <span className="action-count">{post.comments.length}</span>
        </button>
        <button type="button" className="action-btn" onClick={onShare} aria-label="Bagikan postingan">
          <ShareNetwork size={25} aria-hidden="true" />
        </button>
        <span className="spacer" />
        <button type="button" className={isSaved ? "action-btn saved" : "action-btn"} onClick={() => toggleSave(post)} aria-pressed={isSaved} aria-label={isSaved ? "Hapus dari Saved" : "Simpan postingan"}>
          <BookmarkSimple size={25} weight={isSaved ? "fill" : "regular"} aria-hidden="true" />
        </button>
      </div>

      <div className="post-body">
        {post.caption.trim() ? <p><strong>@{post.username}</strong> {post.caption}</p> : null}
        {post.mentions?.length ? (
          <div className="mention-row" aria-label="Orang yang ditag">
            {post.mentions.map((username) => (
              <Link key={username} href={`/profile/${username}`} className="tag">@{username}</Link>
            ))}
          </div>
        ) : null}
        {spot ? (
          <Link href={`/spots/${spot.slug}`} className="spot-tag">
            <MapPin size={17} weight="duotone" aria-hidden="true" /> {spot.name}
          </Link>
        ) : null}
      </div>

      <AnimatePresence initial={false}>
        {commentOpen ? (
          <motion.div
            className="comments"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {post.comments.length ? post.comments.map((c) => (
              <div key={c.id} className="comment-row">
                <p><strong>@{c.username}</strong> {c.text}</p>
                {c.username !== profile.username ? (
                  <ReportButton targetType="comment" targetId={c.id} targetLabel={`Komentar @${c.username}: ${c.text.slice(0, 70)}`} compact />
                ) : null}
              </div>
            )) : <p className="muted">Belum ada komentar.</p>}
            {isSuspended ? (
              <p className="form-error" role="alert">Akun kamu sedang dibatasi admin, jadi belum bisa berkomentar.</p>
            ) : (
              <form onSubmit={submitComment} className="comment-form">
                <label className="sr-only" htmlFor={`comment-${post.id}`}>Tulis komentar</label>
                <input id={`comment-${post.id}`} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Tulis komentar..." maxLength={280} />
                <button type="submit" className="icon-btn send-btn" aria-label="Kirim komentar" disabled={!draft.trim()}>
                  <PaperPlaneTilt size={21} weight="fill" aria-hidden="true" />
                </button>
              </form>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.article>
  );
}
