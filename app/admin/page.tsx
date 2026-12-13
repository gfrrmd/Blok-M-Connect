"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDots, ChatCircle, CheckCircle, ClockCountdown, Eye, EyeSlash, Flag, House, ListChecks,
  MagnifyingGlass, MapPin, PencilSimple, Plus, SealCheck, ShieldCheck, ShieldSlash, SignIn, Trash, UserCircle, UsersThree, XCircle,
} from "@phosphor-icons/react";
import { categories, type Category, type Circle, type CommunityEvent, type Spot } from "@/lib/data";
import { optimizedMediaUrl, validateMediaFile } from "@/lib/cloudinary";
import { useStore } from "@/lib/store";
import { Avatar, EmptyState, PageShell, VerifiedBadge } from "@/components/ui";
import { useConfirm, type ConfirmOptions } from "@/components/confirm-dialog";

type Tab = "ringkasan" | "persetujuan" | "laporan" | "postingan" | "komentar" | "story" | "user" | "spot" | "event" | "circle" | "log";

const tabs: { id: Tab; label: string; icon: typeof House }[] = [
  { id: "ringkasan", label: "Ringkasan", icon: ListChecks },
  { id: "persetujuan", label: "Persetujuan", icon: CheckCircle },
  { id: "laporan", label: "Laporan", icon: Flag },
  { id: "postingan", label: "Postingan", icon: Eye },
  { id: "komentar", label: "Komentar", icon: ChatCircle },
  { id: "story", label: "Story", icon: ClockCountdown },
  { id: "user", label: "User", icon: UserCircle },
  { id: "spot", label: "Spot", icon: MapPin },
  { id: "event", label: "Event", icon: CalendarDots },
  { id: "circle", label: "Circle", icon: UsersThree },
  { id: "log", label: "Log", icon: ShieldCheck },
];

const statusLabel = (status?: string) =>
  status === "hidden" ? "Disembunyikan" : status === "removed" ? "Dihapus" : "Tampil";

export default function AdminPage() {
  const store = useStore();
  const confirm = useConfirm();
  const {
    ready, isAdmin, demoAdminAvailable, enterDemoAdmin, exitDemoAdmin, userEmail, profile,
    reports, moderationActions, allPosts, profiles, spots, events, circles, allStories,
  } = store;
  const [tab, setTab] = useState<Tab>("ringkasan");
  const [query, setQuery] = useState("");
  const [spotForm, setSpotForm] = useState<{ existing?: Spot; name: string; area: string; description: string; hours: string; imageFile?: File | null; imagePreviewUrl?: string } | null>(null);
  const [savingSpot, setSavingSpot] = useState(false);
  const [eventForm, setEventForm] = useState<{ existing?: CommunityEvent; title: string; description: string; spotSlug: string; dateLabel: string; timeLabel: string; startsAt: string } | null>(null);
  const [circleForm, setCircleForm] = useState<{ existing?: Circle; name: string; interest: string; description: string; category: Category; spotSlug: string } | null>(null);

  const openReports = reports.filter((r) => r.status === "open");
  const allComments = useMemo(
    () => allPosts.flatMap((post) => post.comments.map((comment) => ({ post, comment }))),
    [allPosts],
  );
  const activeStories = allStories.filter((s) => s.expiresAt > Date.now());
  const q = query.trim().toLowerCase();
  const match = (text: string) => !q || text.toLowerCase().includes(q);

  if (!ready) {
    return (
      <PageShell title="Admin">
        <div className="skeleton-card" role="status" aria-label="Memuat panel admin">
          <span className="skeleton skeleton-line short" />
          <span className="skeleton skeleton-media" />
        </div>
      </PageShell>
    );
  }

  if (!isAdmin) {
    return (
      <PageShell title="Admin">
        <section className="panel admin-denied">
          <ShieldSlash size={54} weight="duotone" color="currentColor" aria-hidden="true" />
          <h2>{userEmail ? "Akun kamu belum jadi admin" : "Login dulu sebagai admin"}</h2>
          <p className="muted">
            {userEmail
              ? `Kamu login sebagai ${userEmail} dengan username @${profile.username}. Minta pemilik komunitas menjadikan akun ini admin.`
              : "Panel moderasi hanya bisa dibuka oleh akun admin yang sudah login."}
          </p>
          <div className="card-actions" style={{ justifyContent: "center" }}>
            {!userEmail ? (
              <Link href="/login" className="btn btn-primary"><SignIn size={19} aria-hidden="true" /> Login</Link>
            ) : null}
            <Link href="/" className="btn btn-outline"><House size={19} aria-hidden="true" /> Kembali ke feed</Link>
            {demoAdminAvailable ? (
              <button type="button" className="btn btn-outline" onClick={enterDemoAdmin}>
                <ShieldCheck size={19} aria-hidden="true" /> Coba panel admin demo (data contoh)
              </button>
            ) : null}
          </div>
          {demoAdminAvailable ? (
            <p className="muted">Kamu sedang memakai mode demo dengan data contoh.</p>
          ) : null}
        </section>
      </PageShell>
    );
  }

  const confirmThen = (
    options: Omit<ConfirmOptions, "onConfirm">,
    fn: () => void | Promise<void>,
  ) => confirm({ ...options, onConfirm: fn });

  return (
    <PageShell
      title="Admin"
    >
      {demoAdminAvailable ? (
        <div className="banner" role="note">
          <span className="demo-dot" aria-hidden="true" />
          <p>Mode admin demo dengan data contoh.</p>
          <button type="button" className="btn btn-small btn-outline" onClick={() => confirm({ title: "Keluar dari mode demo?", description: "Kamu akan kembali ke tampilan biasa.", confirmLabel: "Keluar", loadingLabel: "Memproses...", icon: "logout", onConfirm: exitDemoAdmin })}>Keluar demo</button>
        </div>
      ) : null}

      <div className="chip-row admin-tabs" role="tablist" aria-label="Bagian panel admin">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id} type="button" role="tab" aria-selected={active}
              className={active ? "chip active" : "chip"} onClick={() => { setTab(item.id); setQuery(""); }}
            >
              <Icon size={17} weight={active ? "fill" : "regular"} aria-hidden="true" /> {item.label}
              {item.id === "laporan" && openReports.length ? ` (${openReports.length})` : ""}
              {item.id === "persetujuan" && store.pendingApprovals ? ` (${store.pendingApprovals})` : ""}
            </button>
          );
        })}
      </div>

      {["postingan", "komentar", "user", "story"].includes(tab) ? (
        <div className="search-box">
          <MagnifyingGlass size={22} aria-hidden="true" />
          <label className="sr-only" htmlFor="admin-search">Cari di panel admin</label>
          <input id="admin-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari username atau isi konten..." />
        </div>
      ) : null}

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          {tab === "ringkasan" ? (
            <>
              <div className="admin-stats">
                {[
                  { label: "User terdaftar", value: profiles.length },
                  { label: "Postingan", value: allPosts.filter((p) => p.status !== "removed").length },
                  { label: "Komentar", value: allComments.filter(({ comment }) => comment.status !== "removed").length },
                  { label: "Laporan terbuka", value: openReports.length },
                  { label: "Story aktif", value: activeStories.filter((s) => s.status === "visible").length },
                  { label: "Event", value: events.length },
                ].map((stat) => (
                  <div key={stat.label} className="admin-stat">
                    <strong>{stat.value}</strong>
                    <span>{stat.label}{demoAdminAvailable ? " (contoh)" : ""}</span>
                  </div>
                ))}
              </div>
              <section className="panel" style={{ marginTop: 18 }}>
                <h2 style={{ marginTop: 0 }}>Yang perlu dicek</h2>
                {openReports.length ? (
                  <>
                    <p className="muted">Ada {openReports.length} laporan terbuka menunggu tindakan.</p>
                    <button type="button" className="btn btn-primary" onClick={() => setTab("laporan")}>
                      <Flag size={19} weight="fill" aria-hidden="true" /> Buka antrean laporan
                    </button>
                  </>
                ) : (
                  <p className="muted">Tidak ada laporan terbuka. Komunitas lagi aman.</p>
                )}
                <p className="muted" style={{ marginBottom: 0 }}>
                  Story hilang dari tampilan setelah 24 jam.
                </p>
              </section>
            </>
          ) : null}

          {tab === "persetujuan" ? (
            events.some((e) => e.status === "pending") || circles.some((c) => c.status === "pending") ? (
              <div className="admin-list">
                {events.filter((e) => e.status === "pending").map((event) => (
                  <article key={event.id} className="admin-card">
                    <div className="admin-card-head">
                      <strong>Event: {event.title}</strong>
                      <span className="status-pill warn">Menunggu persetujuan</span>
                    </div>
                    <p style={{ margin: 0 }}>{event.description || "Tanpa deskripsi."}</p>
                    <p className="muted" style={{ margin: 0 }}>
                      Diajukan @{event.organizerUsername ?? "pengguna"} · {event.dateLabel} · {event.timeLabel}
                      {spots.find((spot) => spot.slug === event.spotSlug) ? ` · ${spots.find((spot) => spot.slug === event.spotSlug)?.name}` : ""}
                    </p>
                    <div className="card-actions">
                      <button type="button" className="btn btn-primary btn-small" onClick={() => void store.adminReviewEvent(event, true)}>
                        <CheckCircle size={17} weight="fill" aria-hidden="true" /> Setujui
                      </button>
                      <button type="button" className="btn btn-outline btn-small" onClick={() => confirmThen({ title: `Tolak event ${event.title}?`, description: "Event tidak akan tampil untuk publik. Pengaju melihat label Ditolak.", confirmLabel: "Tolak", loadingLabel: "Memproses...", icon: "shield" }, () => store.adminReviewEvent(event, false))}>
                        <XCircle size={17} aria-hidden="true" /> Tolak
                      </button>
                    </div>
                  </article>
                ))}
                {circles.filter((c) => c.status === "pending").map((circle) => (
                  <article key={circle.id} className="admin-card">
                    <div className="admin-card-head">
                      <strong>Circle: {circle.name}</strong>
                      <span className="status-pill warn">Menunggu persetujuan</span>
                    </div>
                    <p style={{ margin: 0 }}>{circle.description || "Tanpa deskripsi."}</p>
                    <p className="muted" style={{ margin: 0 }}>
                      Diajukan @{circle.createdByUsername ?? "pengguna"} · {circle.interest} · {circle.category}
                      {spots.find((spot) => spot.slug === circle.spotSlug) ? ` · ${spots.find((spot) => spot.slug === circle.spotSlug)?.name}` : ""}
                    </p>
                    <div className="card-actions">
                      <button type="button" className="btn btn-primary btn-small" onClick={() => void store.adminReviewCircle(circle, true)}>
                        <CheckCircle size={17} weight="fill" aria-hidden="true" /> Setujui
                      </button>
                      <button type="button" className="btn btn-outline btn-small" onClick={() => confirmThen({ title: `Tolak circle ${circle.name}?`, description: "Circle tidak akan tampil untuk publik. Pengaju melihat label Ditolak.", confirmLabel: "Tolak", loadingLabel: "Memproses...", icon: "shield" }, () => store.adminReviewCircle(circle, false))}>
                        <XCircle size={17} aria-hidden="true" /> Tolak
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState title="Tidak ada pengajuan" text="Event dan circle baru dari user akan masuk ke sini untuk disetujui." />
            )
          ) : null}

          {tab === "laporan" ? (
            reports.length ? (
              <div className="admin-list">
                {reports.map((report) => (
                  <article key={report.id} className="admin-card">
                    <div className="admin-card-head">
                      <strong>{report.reason}</strong>
                      <span className={report.status === "open" ? "status-pill warn" : "status-pill"}>
                        {report.status === "open" ? "Terbuka" : report.status === "dismissed" ? "Diabaikan" : report.status === "actioned" ? "Ditindak" : "Selesai"}
                      </span>
                    </div>
                    <p style={{ margin: 0 }}>{report.targetLabel}</p>
                    <p className="muted" style={{ margin: 0 }}>
                      Dilaporkan @{report.reporterUsername} · {report.createdLabel} · jenis: {report.targetType}
                      {report.demo ? " · contoh" : ""}{report.reviewedBy ? ` · dicek @${report.reviewedBy}` : ""}
                    </p>
                    {report.note ? <p className="admin-note">Catatan pelapor: {report.note}</p> : null}
                    {report.status === "open" ? (
                      <div className="card-actions">
                        {report.targetType !== "profile" ? (
                          <button type="button" className="btn btn-outline btn-small" onClick={() => void store.resolveReport(report, "hide")}>
                            <EyeSlash size={17} aria-hidden="true" /> Sembunyikan konten
                          </button>
                        ) : null}
                        <button
                          type="button" className="btn btn-outline btn-small"
                          onClick={() => confirmThen(
                            report.targetType === "profile"
                              ? {
                                  title: "Batasi akun ini?",
                                  description: "Akun ini tidak bisa posting dan berkomentar.",
                                  confirmLabel: "Batasi akun",
                                  loadingLabel: "Memproses...",
                                  icon: "shield",
                                }
                              : {
                                  title: "Hapus konten ini?",
                                  description: "Konten akan dihapus permanen dan tidak bisa dikembalikan.",
                                  confirmLabel: "Hapus",
                                  loadingLabel: "Menghapus...",
                                  icon: "trash",
                                },
                            () => store.resolveReport(report, "delete"),
                          )}
                        >
                          <Trash size={17} aria-hidden="true" /> {report.targetType === "profile" ? "Batasi akun" : "Hapus konten"}
                        </button>
                        <button type="button" className="btn btn-outline btn-small" onClick={() => void store.resolveReport(report, "dismiss")}>
                          <XCircle size={17} aria-hidden="true" /> Abaikan laporan
                        </button>
                        <button type="button" className="btn btn-primary btn-small" onClick={() => void store.resolveReport(report, "done")}>
                          <CheckCircle size={17} weight="fill" aria-hidden="true" /> Tandai selesai
                        </button>
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState title="Belum ada laporan" text="Kalau ada user melaporkan postingan, komentar, story, atau profil, laporannya masuk ke sini." href="/" action="Kembali ke feed" />
            )
          ) : null}

          {tab === "postingan" ? (
            <div className="admin-list">
              {allPosts.filter((p) => match(`${p.username} ${p.caption}`)).map((post) => (
                <article key={post.id} className="admin-card admin-media-card">
                  {post.mediaType === "video" ? (
                    <video src={post.image} muted playsInline preload="metadata" aria-label={post.imageAlt} />
                  ) : (
                    <Image src={optimizedMediaUrl(post.image, 400)} alt={post.imageAlt} width={320} height={240} />
                  )}
                  <div className="admin-media-body">
                    <div className="admin-card-head">
                      <strong className="name-line"><span className="name-text">@{post.username}</span>{(post.authorRole === "admin" || post.authorVerified) ? <VerifiedBadge size={14} /> : null}</strong>
                      <span className={post.status === "visible" ? "status-pill ok" : "status-pill warn"}>{statusLabel(post.status)}</span>
                    </div>
                    <p style={{ margin: 0 }}>{post.caption || "Tanpa caption"}</p>
                    <p className="muted" style={{ margin: 0 }}>{post.category} · {post.timeLabel}{post.demo ? " · contoh" : ""}</p>
                    <div className="card-actions">
                      {post.status !== "visible" ? (
                        <button type="button" className="btn btn-outline btn-small" onClick={() => void store.adminSetPostStatus(post, "visible")}>
                          <Eye size={17} aria-hidden="true" /> Tampilkan lagi
                        </button>
                      ) : (
                        <button type="button" className="btn btn-outline btn-small" onClick={() => void store.adminSetPostStatus(post, "hidden")}>
                          <EyeSlash size={17} aria-hidden="true" /> Sembunyikan
                        </button>
                      )}
                      {post.status !== "removed" ? (
                        <button
                          type="button" className="btn btn-outline btn-small"
                          onClick={() => confirmThen({ title: "Hapus postingan ini?", description: "Postingan akan dihapus permanen dan tidak bisa dikembalikan.", confirmLabel: "Hapus", loadingLabel: "Menghapus...", icon: "trash" }, () => store.adminSetPostStatus(post, "removed"))}
                        >
                          <Trash size={17} aria-hidden="true" /> Hapus
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
              {!allPosts.filter((p) => match(`${p.username} ${p.caption}`)).length ? (
                <EmptyState title="Tidak ada postingan cocok" text="Coba kata pencarian lain." />
              ) : null}
            </div>
          ) : null}

          {tab === "komentar" ? (
            <div className="admin-list">
              {allComments.filter(({ post, comment }) => match(`${comment.username} ${comment.text} ${post.caption}`)).map(({ post, comment }) => (
                <article key={comment.id} className="admin-card">
                  <div className="admin-card-head">
                    <strong className="name-line"><span className="name-text">@{comment.username}</span>{(comment.authorRole === "admin" || comment.authorVerified) ? <VerifiedBadge size={14} /> : null}</strong>
                    <span className={comment.status === "visible" ? "status-pill ok" : "status-pill warn"}>{statusLabel(comment.status)}</span>
                  </div>
                  <p style={{ margin: 0 }}>{comment.text}</p>
                  <p className="muted" style={{ margin: 0 }}>Di postingan @{post.username}: {post.caption.slice(0, 80)}</p>
                  <div className="card-actions">
                    {comment.status !== "visible" ? (
                      <button type="button" className="btn btn-outline btn-small" onClick={() => void store.adminSetCommentStatus(post.id, comment.id, "visible")}>
                        <Eye size={17} aria-hidden="true" /> Tampilkan lagi
                      </button>
                    ) : (
                      <button type="button" className="btn btn-outline btn-small" onClick={() => void store.adminSetCommentStatus(post.id, comment.id, "hidden")}>
                        <EyeSlash size={17} aria-hidden="true" /> Sembunyikan
                      </button>
                    )}
                    {comment.status !== "removed" ? (
                      <button
                        type="button" className="btn btn-outline btn-small"
                        onClick={() => confirmThen({ title: "Hapus komentar ini?", description: "Komentar akan dihapus permanen dan tidak bisa dikembalikan.", confirmLabel: "Hapus", loadingLabel: "Menghapus...", icon: "trash" }, () => store.adminSetCommentStatus(post.id, comment.id, "removed"))}
                      >
                        <Trash size={17} aria-hidden="true" /> Hapus
                      </button>
                    ) : null}
                  </div>
                </article>
              ))}
              {!allComments.length ? <EmptyState title="Belum ada komentar" text="Komentar user akan muncul di sini untuk dimoderasi." /> : null}
            </div>
          ) : null}

          {tab === "story" ? (
            <div className="admin-list">
              {allStories.filter((s) => match(`${s.username} ${s.caption}`)).map((story) => (
                <article key={story.id} className="admin-card admin-media-card">
                  {story.mediaType === "video" ? (
                    <video src={story.mediaUrl} muted playsInline preload="metadata" aria-label={story.caption || "Video story"} />
                  ) : (
                    <Image src={optimizedMediaUrl(story.mediaUrl, 400)} alt={story.caption || `Story ${story.displayName}`} width={320} height={240} />
                  )}
                  <div className="admin-media-body">
                    <div className="admin-card-head">
                      <strong className="name-line"><span className="name-text">@{story.username}</span>{(story.authorRole === "admin" || story.authorVerified) ? <VerifiedBadge size={14} /> : null}</strong>
                      <span className={story.status === "visible" && story.expiresAt > Date.now() ? "status-pill ok" : "status-pill warn"}>
                        {story.expiresAt <= Date.now() ? "Kedaluwarsa" : statusLabel(story.status)}
                      </span>
                    </div>
                    <p style={{ margin: 0 }}>{story.caption || "Tanpa caption"}</p>
                    <p className="muted" style={{ margin: 0 }}>
                      Berakhir {new Date(story.expiresAt).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      {story.demo ? " · contoh" : ""}
                    </p>
                    <div className="card-actions">
                      {story.status !== "visible" ? (
                        <button type="button" className="btn btn-outline btn-small" onClick={() => void store.adminSetStoryStatus(story, "visible")}>
                          <Eye size={17} aria-hidden="true" /> Tampilkan lagi
                        </button>
                      ) : (
                        <button type="button" className="btn btn-outline btn-small" onClick={() => void store.adminSetStoryStatus(story, "hidden")}>
                          <EyeSlash size={17} aria-hidden="true" /> Sembunyikan
                        </button>
                      )}
                      {story.status !== "removed" ? (
                        <button
                          type="button" className="btn btn-outline btn-small"
                          onClick={() => confirmThen({ title: "Hapus story ini?", description: "Story akan dihapus permanen dan tidak bisa dikembalikan.", confirmLabel: "Hapus", loadingLabel: "Menghapus...", icon: "trash" }, () => store.adminSetStoryStatus(story, "removed"))}
                        >
                          <Trash size={17} aria-hidden="true" /> Hapus
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
              {!allStories.length ? <EmptyState title="Belum ada story" text="Story aktif dan yang baru kedaluwarsa akan tampil di sini." /> : null}
            </div>
          ) : null}

          {tab === "user" ? (
            <div className="admin-list">
              {profiles.filter((p) => match(`${p.username} ${p.displayName} ${p.bio}`)).map((person) => (
                <article key={person.id} className="admin-card">
                  <div className="person-top">
                    <Avatar name={person.displayName} size={52} src={person.avatarUrl ? optimizedMediaUrl(person.avatarUrl, 160) : undefined} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Link href={`/profile/${person.username}`}><strong className="name-line"><span className="name-text">{person.displayName}</span>{(person.role === "admin" || person.verified) ? <VerifiedBadge size={15} /> : null}</strong></Link>
                      <p>@{person.username}{person.demo ? " · contoh" : ""}</p>
                    </div>
                    <span className={person.status === "suspended" ? "status-pill warn" : "status-pill ok"}>
                      {person.status === "suspended" ? "Dibatasi" : "Aktif"}
                    </span>
                    {person.role === "admin" ? <span className="status-pill"><ShieldCheck size={14} weight="fill" aria-hidden="true" /> Admin</span> : null}
                    {person.role === "admin" ? <span className="status-pill"><SealCheck size={14} weight="fill" aria-hidden="true" /> Verified (admin)</span> : person.verified ? <span className="status-pill"><SealCheck size={14} weight="fill" aria-hidden="true" /> Verified</span> : null}
                  </div>
                  <p className="muted" style={{ margin: 0 }}>{person.bio || "Belum ada bio."}</p>
                  <div className="card-actions">
                    <Link href={`/profile/${person.username}`} className="btn btn-outline btn-small">Lihat profil</Link>
                    {person.username !== profile.username ? (
                      <>
                        {person.status === "suspended" ? (
                          <button type="button" className="btn btn-outline btn-small" onClick={() => void store.adminSetUserStatus(person, "active")}>
                            <CheckCircle size={17} aria-hidden="true" /> Aktifkan lagi
                          </button>
                        ) : (
                          <button
                            type="button" className="btn btn-outline btn-small"
                            onClick={() => confirmThen({ title: `Batasi @${person.username}?`, description: "Akun ini tidak bisa posting, komentar, dan membuat story.", confirmLabel: "Batasi akun", loadingLabel: "Memproses...", icon: "shield" }, () => store.adminSetUserStatus(person, "suspended"))}
                          >
                            <ShieldSlash size={17} aria-hidden="true" /> Batasi akun
                          </button>
                        )}
                        {person.role !== "admin" ? (
                          person.verified ? (
                            <button
                              type="button" className="btn btn-outline btn-small"
                              onClick={() => confirmThen({ title: `Cabut verified @${person.username}?`, description: "Ikon verified di akun ini akan hilang.", confirmLabel: "Cabut verified", loadingLabel: "Memproses...", icon: "shield" }, () => store.adminSetUserVerified(person, false))}
                            >
                              <SealCheck size={17} aria-hidden="true" /> Cabut verified
                            </button>
                          ) : (
                            <button type="button" className="btn btn-outline btn-small" onClick={() => void store.adminSetUserVerified(person, true)}>
                              <SealCheck size={17} weight="fill" aria-hidden="true" /> Beri verified
                            </button>
                          )
                        ) : null}
                        {person.role === "admin" ? (
                          <button
                            type="button" className="btn btn-outline btn-small"
                            onClick={() => confirmThen({ title: `Cabut admin @${person.username}?`, description: "Akun ini tidak lagi bisa membuka panel admin.", confirmLabel: "Cabut admin", loadingLabel: "Memproses...", icon: "shield" }, () => store.adminSetUserRole(person, "member"))}
                          >
                            <ShieldSlash size={17} aria-hidden="true" /> Cabut admin
                          </button>
                        ) : (
                          <button
                            type="button" className="btn btn-primary btn-small"
                            onClick={() => confirmThen({ title: `Jadikan @${person.username} admin?`, description: "Akun ini bisa memoderasi semua konten dan pengguna.", confirmLabel: "Jadikan admin", loadingLabel: "Memproses...", icon: "shield" }, () => store.adminSetUserRole(person, "admin"))}
                          >
                            <ShieldCheck size={17} weight="fill" aria-hidden="true" /> Jadikan admin
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="muted">Ini akun kamu. Admin diri sendiri tidak bisa dicabut dari panel.</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : null}

          {tab === "spot" ? (
            <>
              <div className="card-actions" style={{ marginBottom: 14 }}>
                <button type="button" className="btn btn-primary" onClick={() => setSpotForm({ name: "", area: "", description: "", hours: "" })}>
                  <Plus size={18} weight="bold" aria-hidden="true" /> Tambah spot
                </button>
              </div>
              {spotForm ? (
                <form
                  className="panel admin-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setSavingSpot(true);
                    try {
                      await store.adminSaveSpot(spotForm, spotForm.existing);
                      setSpotForm(null);
                    } catch (err) {
                      store.showToast(err instanceof Error ? err.message : "Spot gagal disimpan. Coba lagi nanti.");
                    } finally {
                      setSavingSpot(false);
                    }
                  }}
                >
                  <h2 style={{ marginTop: 0 }}>{spotForm.existing ? "Edit spot" : "Spot baru"}</h2>
                  <div className="field"><label htmlFor="spot-name">Nama spot</label>
                    <input id="spot-name" value={spotForm.name} onChange={(e) => setSpotForm({ ...spotForm, name: e.target.value })} required maxLength={80} /></div>
                  <div className="field"><label htmlFor="spot-area">Alamat atau area</label>
                    <input id="spot-area" value={spotForm.area} onChange={(e) => setSpotForm({ ...spotForm, area: e.target.value })} maxLength={120} /></div>
                  <div className="field"><label htmlFor="spot-desc">Deskripsi</label>
                    <textarea id="spot-desc" value={spotForm.description} onChange={(e) => setSpotForm({ ...spotForm, description: e.target.value })} maxLength={400} /></div>
                  <div className="field"><label htmlFor="spot-hours">Jam buka</label>
                    <input id="spot-hours" value={spotForm.hours} onChange={(e) => setSpotForm({ ...spotForm, hours: e.target.value })} maxLength={120} placeholder="Contoh: tiap hari 10.00 sampai 22.00" /></div>
                  <div className="field"><label htmlFor="spot-photo">Foto spot</label>
                    {(spotForm.imagePreviewUrl || spotForm.existing?.image) ? (
                      <Image
                        src={spotForm.imagePreviewUrl ?? optimizedMediaUrl(spotForm.existing!.image, 800)}
                        alt={spotForm.existing?.imageAlt ?? "Foto spot terpilih"}
                        width={640} height={360} unoptimized={Boolean(spotForm.imagePreviewUrl)}
                        style={{ width: "100%", height: "auto", aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 12 }}
                      />
                    ) : null}
                    <input
                      id="spot-photo" type="file" accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        if (!file) return;
                        const problem = validateMediaFile(file, "image");
                        if (problem) { store.showToast(problem); e.target.value = ""; return; }
                        setSpotForm({ ...spotForm, imageFile: file, imagePreviewUrl: URL.createObjectURL(file) });
                      }}
                    />
                    <small className="muted">{spotForm.existing ? "Kosongkan kalau foto lama mau dipertahankan." : "Foto ini tampil di daftar dan halaman spot."}</small>
                  </div>
                  <div className="card-actions">
                    <button type="submit" className="btn btn-primary" disabled={savingSpot}>{savingSpot ? "Menyimpan..." : "Simpan spot"}</button>
                    <button type="button" className="btn btn-outline" disabled={savingSpot} onClick={() => setSpotForm(null)}>Batal</button>
                  </div>
                </form>
              ) : null}
              <div className="admin-list">
                {spots.map((spot) => (
                  <article key={spot.id} className="admin-card">
                    <div className="admin-card-head"><strong>{spot.name}</strong><span className="muted">{spot.area}</span></div>
                    <p className="muted" style={{ margin: 0 }}>{spot.description}</p>
                    <div className="card-actions">
                      <Link href={`/spots/${spot.slug}`} className="btn btn-outline btn-small">Lihat</Link>
                      <button type="button" className="btn btn-outline btn-small" onClick={() => setSpotForm({ existing: spot, name: spot.name, area: spot.area, description: spot.description, hours: spot.hours })}>
                        <PencilSimple size={16} aria-hidden="true" /> Edit
                      </button>
                      <button type="button" className="btn btn-outline btn-small" onClick={() => confirmThen({ title: `Hapus spot ${spot.name}?`, description: "Postingan di spot ini tetap ada, hanya tag spotnya yang dilepas.", confirmLabel: "Hapus", loadingLabel: "Menghapus...", icon: "trash" }, () => store.adminDeleteSpot(spot))}>
                        <Trash size={16} aria-hidden="true" /> Hapus
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          ) : null}

          {tab === "event" ? (
            <>
              <div className="card-actions" style={{ marginBottom: 14 }}>
                <button type="button" className="btn btn-primary" onClick={() => setEventForm({ title: "", description: "", spotSlug: spots[0]?.slug ?? "", dateLabel: "", timeLabel: "", startsAt: "" })}>
                  <Plus size={18} weight="bold" aria-hidden="true" /> Tambah event
                </button>
              </div>
              {eventForm ? (
                <form
                  className="panel admin-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await store.adminSaveEvent(eventForm, eventForm.existing);
                    setEventForm(null);
                  }}
                >
                  <h2 style={{ marginTop: 0 }}>{eventForm.existing ? "Edit event" : "Event baru"}</h2>
                  <div className="field"><label htmlFor="event-title">Judul event</label>
                    <input id="event-title" value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} required maxLength={100} /></div>
                  <div className="field"><label htmlFor="event-desc">Deskripsi</label>
                    <textarea id="event-desc" value={eventForm.description} onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })} maxLength={500} /></div>
                  <div className="field"><label htmlFor="event-spot">Spot</label>
                    <select id="event-spot" value={eventForm.spotSlug} onChange={(e) => setEventForm({ ...eventForm, spotSlug: e.target.value })}>
                      {spots.map((spot) => <option key={spot.id} value={spot.slug}>{spot.name}</option>)}
                    </select></div>
                  <div className="field"><label htmlFor="event-when">Tanggal dan jam mulai</label>
                    <input id="event-when" type="datetime-local" value={eventForm.startsAt} onChange={(e) => {
                      const value = e.target.value;
                      const date = value ? new Date(value) : null;
                      setEventForm({
                        ...eventForm, startsAt: value,
                        dateLabel: date ? date.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }) : "",
                        timeLabel: date ? date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "",
                      });
                    }} required /></div>
                  <div className="card-actions">
                    <button type="submit" className="btn btn-primary">Simpan event</button>
                    <button type="button" className="btn btn-outline" onClick={() => setEventForm(null)}>Batal</button>
                  </div>
                </form>
              ) : null}
              <div className="admin-list">
                {events.map((event) => (
                  <article key={event.id} className="admin-card">
                    <div className="admin-card-head">
                      <strong>{event.title}</strong>
                      {event.demo ? <span className="demo-label">Contoh</span> : null}
                      {event.status === "pending" ? <span className="status-pill warn">Menunggu persetujuan</span> : null}
                      {event.status === "rejected" ? <span className="status-pill">Ditolak</span> : null}
                    </div>
                    <p className="muted" style={{ margin: 0 }}>{event.dateLabel} · {event.timeLabel} · {spots.find((s) => s.slug === event.spotSlug)?.name ?? event.spotSlug} · {event.attendees} RSVP</p>
                    <p style={{ margin: 0 }}>{event.description}</p>
                    <div className="card-actions">
                      <button type="button" className="btn btn-outline btn-small" onClick={() => setEventForm({ existing: event, title: event.title, description: event.description, spotSlug: event.spotSlug, dateLabel: event.dateLabel, timeLabel: event.timeLabel, startsAt: "" })}>
                        <PencilSimple size={16} aria-hidden="true" /> Edit
                      </button>
                      <button type="button" className="btn btn-outline btn-small" onClick={() => confirmThen({ title: `Hapus event ${event.title}?`, description: "Event akan dihapus permanen dan tidak bisa dikembalikan.", confirmLabel: "Hapus", loadingLabel: "Menghapus...", icon: "trash" }, () => store.adminDeleteEvent(event))}>
                        <Trash size={16} aria-hidden="true" /> Hapus
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          ) : null}

          {tab === "circle" ? (
            <>
              <div className="card-actions" style={{ marginBottom: 14 }}>
                <button type="button" className="btn btn-primary" onClick={() => setCircleForm({ name: "", interest: "", description: "", category: "Nongkrong", spotSlug: spots[0]?.slug ?? "" })}>
                  <Plus size={18} weight="bold" aria-hidden="true" /> Tambah circle
                </button>
              </div>
              {circleForm ? (
                <form
                  className="panel admin-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await store.adminSaveCircle(circleForm, circleForm.existing);
                    setCircleForm(null);
                  }}
                >
                  <h2 style={{ marginTop: 0 }}>{circleForm.existing ? "Edit circle" : "Circle baru"}</h2>
                  <div className="field"><label htmlFor="circle-name">Nama circle</label>
                    <input id="circle-name" value={circleForm.name} onChange={(e) => setCircleForm({ ...circleForm, name: e.target.value })} required maxLength={80} /></div>
                  <div className="field"><label htmlFor="circle-interest">Minat utama</label>
                    <input id="circle-interest" value={circleForm.interest} onChange={(e) => setCircleForm({ ...circleForm, interest: e.target.value })} required maxLength={40} placeholder="Contoh: Kopi" /></div>
                  <div className="field"><label htmlFor="circle-desc">Deskripsi</label>
                    <textarea id="circle-desc" value={circleForm.description} onChange={(e) => setCircleForm({ ...circleForm, description: e.target.value })} maxLength={400} /></div>
                  <div className="field"><label htmlFor="circle-category">Kategori</label>
                    <select id="circle-category" value={circleForm.category} onChange={(e) => setCircleForm({ ...circleForm, category: e.target.value as Category })}>
                      {categories.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select></div>
                  <div className="field"><label htmlFor="circle-spot">Spot markas</label>
                    <select id="circle-spot" value={circleForm.spotSlug} onChange={(e) => setCircleForm({ ...circleForm, spotSlug: e.target.value })}>
                      {spots.map((spot) => <option key={spot.id} value={spot.slug}>{spot.name}</option>)}
                    </select></div>
                  <div className="card-actions">
                    <button type="submit" className="btn btn-primary">Simpan circle</button>
                    <button type="button" className="btn btn-outline" onClick={() => setCircleForm(null)}>Batal</button>
                  </div>
                </form>
              ) : null}
              <div className="admin-list">
                {circles.map((circle) => (
                  <article key={circle.id} className="admin-card">
                    <div className="admin-card-head">
                      <strong>{circle.name}</strong>
                      {circle.demo ? <span className="demo-label">Contoh</span> : null}
                      {circle.status === "pending" ? <span className="status-pill warn">Menunggu persetujuan</span> : null}
                      {circle.status === "rejected" ? <span className="status-pill">Ditolak</span> : null}
                    </div>
                    <p className="muted" style={{ margin: 0 }}>{circle.interest} · {circle.memberUsernames.length} anggota · {spots.find((s) => s.slug === circle.spotSlug)?.name ?? circle.spotSlug}</p>
                    <p style={{ margin: 0 }}>{circle.description}</p>
                    <div className="card-actions">
                      <Link href={`/circles/${circle.slug}`} className="btn btn-outline btn-small">Lihat</Link>
                      <button type="button" className="btn btn-outline btn-small" onClick={() => setCircleForm({ existing: circle, name: circle.name, interest: circle.interest, description: circle.description, category: circle.category, spotSlug: circle.spotSlug })}>
                        <PencilSimple size={16} aria-hidden="true" /> Edit
                      </button>
                      <button type="button" className="btn btn-outline btn-small" onClick={() => confirmThen({ title: `Hapus circle ${circle.name}?`, description: "Circle akan dihapus permanen dan anggotanya akan dilepas.", confirmLabel: "Hapus", loadingLabel: "Menghapus...", icon: "trash" }, () => store.adminDeleteCircle(circle))}>
                        <Trash size={16} aria-hidden="true" /> Hapus
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          ) : null}

          {tab === "log" ? (
            moderationActions.length ? (
              <div className="admin-list">
                {moderationActions.map((action) => (
                  <article key={action.id} className="admin-card">
                    <div className="admin-card-head">
                      <strong>{action.action}</strong>
                      <span className="muted">{action.createdLabel}</span>
                    </div>
                    <p style={{ margin: 0 }}>{action.targetLabel}</p>
                    <p className="muted" style={{ margin: 0 }}>
                      Oleh @{action.adminUsername} · jenis: {action.targetType}{action.demo ? " · contoh" : ""}
                      {action.reason ? ` · alasan: ${action.reason}` : ""}
                    </p>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState title="Log masih kosong" text="Setiap aksi moderasi admin akan tercatat di sini." />
            )
          ) : null}
        </motion.div>
      </AnimatePresence>
    </PageShell>
  );
}
