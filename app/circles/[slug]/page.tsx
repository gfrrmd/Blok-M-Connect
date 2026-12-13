"use client";

import { use } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, CalendarDots, CheckCircle, MapPin } from "@phosphor-icons/react";
import { PostCard } from "@/components/post-card";
import { Avatar, DemoBanner, EmptyState, FeedSkeleton, VerifiedBadge } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function CircleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { ready, circles, joinedCircles, toggleCircle, spots, posts, events, profiles, following, toggleFollow, profile } = useStore();
  const circle = circles.find((c) => c.slug === slug);
  if (!ready) return <FeedSkeleton />;
  if (!circle) return <EmptyState title="Circle tidak ditemukan" text="Circle ini belum ada." href="/community?tab=circles" action="Lihat semua circles" />;

  const joined = joinedCircles.has(circle.slug);
  const spot = spots.find((s) => s.slug === circle.spotSlug);
  const members = profiles.filter((p) => circle.memberUsernames.includes(p.username));
  const relatedPosts = posts.filter((p) => p.category === circle.category || circle.memberUsernames.includes(p.username));
  const relatedEvents = events.filter((e) => (e.circleSlug === circle.slug || e.spotSlug === circle.spotSlug) && (!e.status || e.status === "approved"));

  return (
    <motion.div className="page-shell" initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}>
      <Link href="/community?tab=circles" className="back-link" style={{ marginBottom: 8 }}><ArrowLeft size={18} aria-hidden="true" /> Semua circles</Link>
      <section className="panel" style={{ marginBottom: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "start" }}>
          <div>
            <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.05 }}>{circle.name}</h1>
            <p className="muted" style={{ margin: 0, maxWidth: "62ch" }}>{circle.description}</p>
          </div>
          {circle.demo ? <span className="demo-label">Circle contoh</span> : null}
          {circle.status === "pending" ? <span className="demo-label">Menunggu persetujuan admin</span> : null}
          {circle.status === "rejected" ? <span className="demo-label">Ditolak admin</span> : null}
        </div>
        <div className="tag-row" style={{ margin: "14px 0" }}><span className="tag">{circle.interest}</span><span className="tag">{members.length + (joined ? 1 : 0)} anggota{circle.demo ? " (contoh)" : ""}</span></div>
        {spot ? <Link href={`/spots/${spot.slug}`} className="meta-line" style={{ fontWeight: 800, minHeight: 44 }}><MapPin size={18} weight="duotone" aria-hidden="true" /> Basis: {spot.name}</Link> : null}
        <div className="card-actions">
          <button type="button" className={joined ? "btn btn-outline" : "btn btn-primary"} onClick={() => toggleCircle(circle.slug)} aria-pressed={joined} disabled={Boolean(circle.status && circle.status !== "approved")}>
            {joined ? <><CheckCircle size={19} weight="fill" aria-hidden="true" /> Sudah join, klik untuk keluar</> : "Join circle ini"}
          </button>
          <Link href={`/create?spot=${circle.spotSlug}`} className="btn btn-outline">Posting untuk circle</Link>
        </div>
      </section>

      <DemoBanner />

      <div className="section-title"><h2>Anggota</h2><Link href="/community?tab=people">Cari orang lain</Link></div>
      <div className="card-grid">
        {members.map((member) => (
          <article className="person-card" key={member.id}>
            <div className="person-top">
              <Link href={`/profile/${member.username}`} aria-label={`Profil ${member.displayName}`}><Avatar name={member.displayName} size={52} src={member.avatarUrl || undefined} /></Link>
              <div>
                <Link href={`/profile/${member.username}`}><strong className="name-line"><span className="name-text">{member.displayName}</span>{(member.role === "admin" || member.verified) ? <VerifiedBadge size={15} /> : null}</strong></Link>
                <p>@{member.username}{member.badge && member.badge !== "Anak M" ? ` · ${member.badge}` : ""}</p>
              </div>
            </div>
            <div className="tag-row">{member.interests.map((item) => <span className="tag" key={item}>{item}</span>)}</div>
            {member.username !== profile.username ? (
              <button type="button" className={following.has(member.username) ? "btn btn-outline full" : "btn btn-primary full"} onClick={() => toggleFollow(member.username)} aria-pressed={following.has(member.username)}>
                {following.has(member.username) ? "Diikuti" : "Ikuti"}
              </button>
            ) : null}
          </article>
        ))}
      </div>

      <div className="section-title"><h2>Event circle</h2><Link href="/community?tab=events">Semua event</Link></div>
      {relatedEvents.length ? (
        <div className="card-grid">
          {relatedEvents.map((event) => (
            <article className="event-card" key={event.id}><div className="card-body">
              <p className="event-date"><CalendarDots size={19} weight="duotone" aria-hidden="true" /> {event.dateLabel}, {event.timeLabel}</p>
              <h3>{event.title}</h3>
              <p>{event.description}</p>
              <Link href="/community?tab=events" className="btn btn-outline btn-small">Lihat siapa yang datang dan RSVP</Link>
            </div></article>
          ))}
        </div>
      ) : <EmptyState title="Belum ada event circle" text="Event berikutnya muncul di sini." href="/community?tab=events" action="Lihat event lain" />}

      <div className="section-title"><h2>Postingan terkait</h2></div>
      {relatedPosts.length ? (
        <div className="feed-column" style={{ maxWidth: 640 }}>
          {relatedPosts.slice(0, 4).map((post, i) => <PostCard key={post.id} post={post} index={i} />)}
        </div>
      ) : <EmptyState title="Belum ada postingan terkait" text="Jadi yang pertama posting." href={`/create?spot=${circle.spotSlug}`} action="Buat postingan" />}
    </motion.div>
  );
}
