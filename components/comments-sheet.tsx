"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useDragControls, useMotionValue } from "framer-motion";
import { ChatCircle, Heart, X } from "@phosphor-icons/react";
import type { Post, PostComment } from "@/lib/data";
import { optimizedMediaUrl } from "@/lib/cloudinary";
import { useStore } from "@/lib/store";
import { Avatar, VerifiedBadge } from "./ui";
import { ReportButton } from "./report-button";
import { useConfirm } from "./confirm-dialog";

type ReplyTarget = { rootId: string; username: string };

function relativeTime(createdAt?: number) {
  if (!createdAt) return "baru saja";
  const diff = Math.max(0, Date.now() - createdAt);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "baru saja";
  if (minutes < 60) return `${minutes} mnt`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks} mgg`;
  return new Date(createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function CommentText({ text }: { text: string }) {
  const parts = text.split(/(@[a-z0-9._]+)/gi);
  return (
    <p className="comment-sheet-text">
      {parts.map((part, index) => part.startsWith("@") ? (
        <Link key={`${part}-${index}`} href={`/profile/${part.slice(1)}`} className="comment-mention">{part}</Link>
      ) : <span key={index}>{part}</span>)}
    </p>
  );
}

export function CommentsSheet({ post, open, onClose }: { post: Post; open: boolean; onClose: () => void }) {
  const {
    profile, profiles, likedComments, addComment, toggleCommentLike,
    deleteComment, isSuspended, isAdmin, showToast, isGuest,
  } = useStore();
  const confirm = useConfirm();
  const dragControls = useDragControls();
  // Offset sheet saat ditarik turun dari daftar komentar (sudah mentok atas).
  const pullY = useMotionValue(0);
  const pullAnimationRef = useRef<ReturnType<typeof animate> | null>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<ReplyTarget | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [sending, setSending] = useState(false);
  const [viewport, setViewport] = useState<{ height: number; keyboardInset: number } | null>(null);

  const roots = useMemo(
    () => post.comments
      .filter((comment) => !comment.parentId)
      .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0)),
    [post.comments],
  );
  const repliesByRoot = useMemo(() => {
    const map = new Map<string, PostComment[]>();
    for (const comment of post.comments) {
      if (!comment.parentId) continue;
      map.set(comment.parentId, [...(map.get(comment.parentId) ?? []), comment]);
    }
    for (const replies of map.values()) replies.sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
    return map;
  }, [post.comments]);

  useEffect(() => {
    if (!open) return;
    pullY.set(0);
    // Kunci layar belakang sepenuhnya: body dibuat fixed di posisi scroll
    // saat ini. Overflow hidden saja tidak mengunci scroll sentuh di
    // Safari iOS, jadi menggeser area mana pun di sheet (termasuk kaki
    // "Tambahkan komentar") masih bisa menggeser beranda di belakangnya.
    const scrollY = window.scrollY;
    const lockedPath = window.location.pathname;
    const body = document.body;
    const previousBody = {
      overflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
    };
    const previousHtmlOverflow = document.documentElement.style.overflow;
    const previousOverscroll = document.documentElement.style.overscrollBehavior;
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    document.documentElement.style.overflow = "hidden";
    document.documentElement.style.overscrollBehavior = "none";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onCloseRef.current(); };
    window.addEventListener("keydown", onKey);
    const vv = window.visualViewport;
    const updateViewport = () => {
      if (!vv) return;
      // Backdrop tetap menutup layar penuh; sheet digeser naik sebesar
      // tinggi keyboard. Cara lama (backdrop setinggi visual viewport)
      // menyisakan celah di atas keyboard yang memperlihatkan beranda
      // terang di belakang sheet, seperti strip gambar di screenshot.
      setViewport({
        height: vv.height,
        keyboardInset: Math.max(0, window.innerHeight - vv.height - vv.offsetTop),
      });
    };
    updateViewport();
    vv?.addEventListener("resize", updateViewport);
    vv?.addEventListener("scroll", updateViewport);
    return () => {
      body.style.overflow = previousBody.overflow;
      body.style.position = previousBody.position;
      body.style.top = previousBody.top;
      body.style.left = previousBody.left;
      body.style.right = previousBody.right;
      body.style.width = previousBody.width;
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.documentElement.style.overscrollBehavior = previousOverscroll;
      // Kembalikan posisi beranda persis seperti sebelum sheet dibuka,
      // kecuali pengguna sudah pindah halaman lewat tautan di sheet.
      if (window.location.pathname === lockedPath) window.scrollTo(0, scrollY);
      window.removeEventListener("keydown", onKey);
      vv?.removeEventListener("resize", updateViewport);
      vv?.removeEventListener("scroll", updateViewport);
    };
  }, [open, pullY]);

  // Gesture tarik-turun dari daftar komentar: kalau daftar sudah mentok di
  // atas lalu jari terus turun, sheet ikut turun mengikuti jari (lepas jauh
  // atau cepat = tutup, lepas dekat = balik naik). Di batas atas/bawah
  // sentuhan dicegah menjalar, jadi layar belakang tidak ikut terscroll
  // (overflow hidden saja tidak cukup di Safari iOS).
  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    const backdrop = backdropRef.current;
    if (!list || !backdrop) return;

    let startX = 0;
    let startY = 0;
    let lastY = 0;
    let lastTime = 0;
    let velocity = 0; // px per ms, positif = turun
    let pull = 0;
    let pulling = false;

    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      pullAnimationRef.current?.stop();
      startX = touch.clientX;
      startY = touch.clientY;
      lastY = touch.clientY;
      lastTime = event.timeStamp;
      velocity = 0;
      pull = pullY.get();
      pulling = pull > 0;
    };

    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      const delta = touch.clientY - lastY;
      const elapsed = event.timeStamp - lastTime;
      if (elapsed > 0) velocity = delta / elapsed;
      lastY = touch.clientY;
      lastTime = event.timeStamp;

      if (pulling) {
        pull = Math.max(0, pull + delta);
        pullY.set(pull);
        event.preventDefault();
        return;
      }
      const totalY = touch.clientY - startY;
      const totalX = touch.clientX - startX;
      if (delta > 0 && totalY > 6 && Math.abs(totalY) > Math.abs(totalX) && list.scrollTop <= 0) {
        pulling = true;
        pull = Math.max(0, totalY - 6);
        pullY.set(pull);
        event.preventDefault();
        return;
      }
      // Mentok bawah (atau daftar tidak bisa scroll) dan jari terus naik:
      // tahan di sini supaya tidak menjalar ke layar belakang.
      const atBottom = list.scrollTop + list.clientHeight >= list.scrollHeight - 1;
      if (delta < 0 && atBottom) event.preventDefault();
    };

    const onTouchEnd = () => {
      if (!pulling) return;
      pulling = false;
      if (pull > 84 || (pull > 36 && velocity > 0.48)) {
        onCloseRef.current();
        return;
      }
      pull = 0;
      pullAnimationRef.current = animate(pullY, 0, { type: "spring", damping: 32, stiffness: 360, mass: 0.9 });
    };

    // Sentuhan di luar daftar (backdrop, kepala, kaki "Tambahkan
    // komentar") tidak boleh menggeser layar belakang. Dipasang di
    // document supaya tetap kena di area mana pun selama sheet terbuka.
    const onDocumentTouchMove = (event: TouchEvent) => {
      if ((event.target as HTMLElement).closest(".comments-sheet-list")) return;
      event.preventDefault();
    };

    list.addEventListener("touchstart", onTouchStart, { passive: true });
    list.addEventListener("touchmove", onTouchMove, { passive: false });
    list.addEventListener("touchend", onTouchEnd);
    list.addEventListener("touchcancel", onTouchEnd);
    document.addEventListener("touchmove", onDocumentTouchMove, { passive: false });
    return () => {
      list.removeEventListener("touchstart", onTouchStart);
      list.removeEventListener("touchmove", onTouchMove);
      list.removeEventListener("touchend", onTouchEnd);
      list.removeEventListener("touchcancel", onTouchEnd);
      document.removeEventListener("touchmove", onDocumentTouchMove);
    };
  }, [open, pullY]);

  useEffect(() => {
    if (!open) {
      setDraft("");
      setReplyTo(null);
    }
  }, [open]);

  const authorFor = (comment: PostComment) => {
    if (comment.username === profile.username) {
      return { displayName: profile.displayName, avatarUrl: profile.avatarUrl, role: comment.authorRole ?? profile.role, verified: comment.authorVerified ?? profile.verified };
    }
    const person = profiles.find((item) => item.username === comment.username);
    return {
      displayName: comment.displayName ?? person?.displayName ?? comment.username,
      avatarUrl: comment.avatarUrl ?? person?.avatarUrl,
      role: comment.authorRole ?? person?.role,
      verified: comment.authorVerified ?? person?.verified,
    };
  };

  const startReply = (comment: PostComment) => {
    const rootId = comment.parentId ?? comment.id;
    setReplyTo({ rootId, username: comment.username });
    setExpanded((prev) => ({ ...prev, [rootId]: true }));
    setDraft((prev) => {
      const withoutMention = prev.replace(/^@[a-z0-9._]+\s*/i, "");
      return `@${comment.username} ${withoutMention}`;
    });
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const cancelReply = () => {
    setReplyTo(null);
    setDraft((prev) => prev.replace(/^@[a-z0-9._]+\s*/i, ""));
    inputRef.current?.focus();
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      await addComment(post.id, text, replyTo?.rootId ?? null);
      if (replyTo) setExpanded((prev) => ({ ...prev, [replyTo.rootId]: true }));
      setDraft("");
      setReplyTo(null);
      requestAnimationFrame(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
      });
    } catch {
      // Pesan kegagalan sudah ditampilkan store; draft dipertahankan.
    } finally {
      setSending(false);
    }
  };

  const askDelete = (comment: PostComment) => {
    confirm({
      title: "Hapus komentar ini?",
      description: comment.parentId
        ? "Balasan akan dihapus permanen dan tidak bisa dikembalikan."
        : "Komentar dan balasannya akan dihapus permanen dan tidak bisa dikembalikan.",
      confirmLabel: "Hapus",
      loadingLabel: "Menghapus...",
      icon: "trash",
      onConfirm: async () => { await deleteComment(post, comment); },
    });
  };

  const renderComment = (comment: PostComment, isReply = false) => {
    const author = authorFor(comment);
    const liked = likedComments[comment.id] ?? comment.likedByMe ?? false;
    const likeCount = Math.max(0, (comment.likes ?? 0) + (liked === Boolean(comment.likedByMe) ? 0 : liked ? 1 : -1));
    const isOwn = comment.username === profile.username;
    return (
      <article key={comment.id} className={isReply ? "comment-sheet-item is-reply" : "comment-sheet-item"}>
        <Link href={`/profile/${comment.username}`} aria-label={`Profil @${comment.username}`} className="comment-sheet-avatar">
          <Avatar
            name={author.displayName}
            size={isReply ? 32 : 38}
            src={author.avatarUrl ? optimizedMediaUrl(author.avatarUrl, 160) : undefined}
          />
        </Link>
        <div className="comment-sheet-main">
          <div className="comment-sheet-meta">
            <Link href={`/profile/${comment.username}`} className="comment-sheet-username">{comment.username}</Link>
            {(author.role === "admin" || author.verified) ? <VerifiedBadge size={14} /> : null}
            <time>{relativeTime(comment.createdAt)}</time>
          </div>
          <CommentText text={comment.text} />
          <div className="comment-sheet-actions">
            <button type="button" onClick={() => startReply(comment)}>Balas</button>
            {isOwn || isAdmin ? (
              <button type="button" onClick={() => askDelete(comment)}>Hapus</button>
            ) : (
              <ReportButton
                targetType="comment"
                targetId={comment.id}
                targetLabel={`Komentar @${comment.username}: ${comment.text.slice(0, 70)}`}
                variant="text"
                label="Report"
              />
            )}
          </div>
        </div>
        <button
          type="button"
          className={liked ? "comment-like liked" : "comment-like"}
          aria-pressed={liked}
          aria-label={liked ? "Batalkan suka komentar" : "Sukai komentar"}
          onClick={() => toggleCommentLike(post, comment)}
        >
          <motion.span
            key={String(liked)}
            initial={{ scale: liked ? 0.55 : 1 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 520, damping: 18 }}
          >
            <Heart size={19} weight={liked ? "fill" : "regular"} aria-hidden="true" />
          </motion.span>
          {likeCount > 0 ? <span>{likeCount.toLocaleString("id-ID")}</span> : null}
        </button>
      </article>
    );
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          ref={backdropRef}
          className="comments-backdrop"
          style={viewport ? { paddingBottom: viewport.keyboardInset } : undefined}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
        >
          <motion.section
            className="comments-sheet"
            style={viewport ? { maxHeight: viewport.height } : undefined}
            role="dialog"
            aria-modal="true"
            aria-label="Komentar"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 34, stiffness: 340, mass: 0.9 }}
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.55 }}
            dragMomentum={false}
            onDragEnd={(_, info) => {
              if (info.offset.y > 84 || info.velocity.y > 480) onClose();
            }}
            onClick={(event) => event.stopPropagation()}
          >
            {/* Lapisan dalam yang bergerak saat ditarik turun dari daftar;
                section luar tetap mengurus animasi buka/tutup dan drag kepala. */}
            <motion.div className="comments-sheet-inner" style={{ y: pullY }}>
            <div
              className="comments-sheet-head"
              onPointerDown={(event) => dragControls.start(event)}
            >
              <button type="button" className="comments-grabber" aria-label="Tutup komentar" onClick={onClose}>
                <span aria-hidden="true" />
              </button>
              <h2>Komentar</h2>
            </div>

            <div className="comments-sheet-list" ref={listRef}>
              {roots.length ? roots.map((comment) => {
                const replies = repliesByRoot.get(comment.id) ?? [];
                const isExpanded = Boolean(expanded[comment.id]);
                const visibleReplies = isExpanded ? replies : replies.slice(0, 2);
                const hiddenCount = replies.length - visibleReplies.length;
                return (
                  <div key={comment.id} className="comment-thread">
                    {renderComment(comment)}
                    {visibleReplies.map((reply) => renderComment(reply, true))}
                    {replies.length > 2 ? (
                      <button
                        type="button"
                        className="comment-replies-toggle"
                        aria-expanded={isExpanded}
                        onClick={() => setExpanded((prev) => ({ ...prev, [comment.id]: !isExpanded }))}
                      >
                        <span aria-hidden="true" />
                        {isExpanded ? "Sembunyikan balasan" : `Lihat ${hiddenCount} balasan lainnya`}
                      </button>
                    ) : null}
                  </div>
                );
              }) : (
                <div className="comments-empty">
                  <ChatCircle size={42} aria-hidden="true" />
                  <strong>Belum ada komentar</strong>
                  <p>Mulai percakapan tentang momen ini.</p>
                </div>
              )}
            </div>

            <div className="comments-sheet-foot">
              {replyTo ? (
                <div className="comment-replying">
                  <span>Membalas <strong>@{replyTo.username}</strong></span>
                  <button type="button" aria-label="Batalkan balasan" onClick={cancelReply}>
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              ) : null}
              {isGuest ? (
                <Link href="/login" className="btn btn-primary full">Login untuk berkomentar</Link>
              ) : isSuspended ? (
                <p className="comments-suspended" role="alert">Akun kamu sedang dibatasi, jadi belum bisa berkomentar.</p>
              ) : (
                <form className="comments-sheet-form" onSubmit={submit}>
                  <Avatar
                    name={profile.displayName}
                    size={36}
                    src={profile.avatarUrl ? optimizedMediaUrl(profile.avatarUrl, 160) : undefined}
                  />
                  <label className="sr-only" htmlFor={`comments-input-${post.id}`}>Tambahkan komentar</label>
                  <input
                    id={`comments-input-${post.id}`}
                    ref={inputRef}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder={replyTo ? `Balas @${replyTo.username}...` : "Tambahkan komentar..."}
                    maxLength={280}
                    autoComplete="off"
                    enterKeyHint="send"
                  />
                  <AnimatePresence initial={false}>
                    {draft.trim() ? (
                      <motion.button
                        type="submit"
                        className="comments-send"
                        disabled={sending}
                        initial={{ opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 8 }}
                        transition={{ duration: 0.16 }}
                        onClick={() => { if (!draft.trim()) showToast("Tulis komentar dulu."); }}
                      >
                        {sending ? "Mengirim..." : "Kirim"}
                      </motion.button>
                    ) : null}
                  </AnimatePresence>
                </form>
              )}
            </div>
            </motion.div>
          </motion.section>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
