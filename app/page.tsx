"use client";

import Link from "next/link";
import { CalendarDots, MapPin } from "@phosphor-icons/react";
import { PostCard } from "@/components/post-card";
import { StoryStrip } from "@/components/story-strip";
import { Avatar, DemoBanner, EmptyState, FeedSkeleton, VerifiedBadge } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function HomePage() {
  const { ready, posts, spots, events, profiles, following, toggleFollow, isGuest } = useStore();

  return (
    <div className="feed-layout">
      <div className="feed-column">
        <DemoBanner />
        <StoryStrip />
        {!ready ? <FeedSkeleton /> : posts.length ? (
          posts.map((post, i) => <PostCard key={post.id} post={post} index={i} />)
        ) : (
          <EmptyState title="Belum ada postingan" text="Jadi yang pertama posting hari ini." href={isGuest ? "/login" : "/create"} action="Buat postingan" />
        )}
      </div>

      <aside className="rail" aria-label="Event dan orang untuk diikuti">
        <section className="rail-card">
          <h2>Event terdekat</h2>
          {!events.filter((e) => !e.status || e.status === "approved").length ? <p className="muted">Belum ada event.</p> : null}
          {events.filter((e) => !e.status || e.status === "approved").map((event) => (
            <Link key={event.id} href="/community?tab=events" className="rail-event">
              <strong>{event.title}</strong>
              <small><CalendarDots size={15} aria-hidden="true" /> {event.dateLabel}, {event.timeLabel}</small>
              <small><MapPin size={15} aria-hidden="true" /> {spots.find((s) => s.slug === event.spotSlug)?.name}</small>
            </Link>
          ))}
        </section>
        <section className="rail-card">
          <h2>Orang Blok M</h2>
          {!profiles.length ? <p className="muted">Belum ada orang terdaftar.</p> : null}
          {profiles.filter((p) => p.username !== "kamu").slice(0, 4).map((person) => (
            <div className="people-row" key={person.id}>
              <Link href={`/profile/${person.username}`} aria-label={`Profil ${person.displayName}`}>
                <Avatar name={person.displayName} size={38} src={person.avatarUrl || undefined} />
              </Link>
              <span>
                <Link href={`/profile/${person.username}`}><strong className="name-line"><span className="name-text">@{person.username}</span>{(person.role === "admin" || person.verified) ? <VerifiedBadge size={14} /> : null}</strong></Link>
                {person.badge && person.badge !== "Anak M" || person.demo ? <small>{[person.badge && person.badge !== "Anak M" ? person.badge : null, person.demo ? "contoh" : null].filter(Boolean).join(" · ")}</small> : null}
              </span>
              <button type="button" className="btn btn-small btn-outline" onClick={() => toggleFollow(person.username)} aria-pressed={following.has(person.username)}>
                {following.has(person.username) ? "Diikuti" : "Ikuti"}
              </button>
            </div>
          ))}
        </section>
      </aside>
    </div>
  );
}
