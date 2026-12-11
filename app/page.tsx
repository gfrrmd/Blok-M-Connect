"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { CalendarDots, MapPin } from "@phosphor-icons/react";
import { PostCard } from "@/components/post-card";
import { StoryStrip } from "@/components/story-strip";
import { Avatar, DemoBanner, EmptyState, FeedSkeleton } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function HomePage() {
  const { ready, posts, spots, events, profiles, following, toggleFollow, circles, joinedCircles, toggleCircle, onboarded } = useStore();

  return (
    <div className="feed-layout">
      <div className="feed-column">
        <motion.header
          className="page-head"
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1>Hari ini di Blok M</h1>
          <p>People, places, and moments in Blok M. Lihat yang lagi rame, simpan spot buat nanti, lalu ketemu langsung.</p>
        </motion.header>
        <DemoBanner />
        {!onboarded ? (
          <div className="banner" role="note">
            <span className="demo-dot" aria-hidden="true" />
            <p>Baru di sini? Isi minatmu biar rekomendasi orang dan circle langsung nyambung.</p>
            <Link href="/onboarding" className="btn btn-primary btn-small">Mulai kenalan</Link>
          </div>
        ) : null}

        <StoryStrip />

        <section className="lagi-rame" aria-labelledby="lagi-rame-title">
          <h2 id="lagi-rame-title">Lagi rame</h2>
          <p>Spot dan event yang bisa kamu buka sekarang.</p>
          <div className="rame-row">
            {spots.map((spot, i) => (
              <motion.div key={spot.id} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.06, type: "spring", stiffness: 300, damping: 22 }}>
                <Link href={`/spots/${spot.slug}`} className="rame-item">
                  <span className="rame-ring">
                    <Image src={spot.image} alt="" width={160} height={160} />
                  </span>
                  {spot.name.replace(" Martha Christina Tiahahu", "")}
                </Link>
              </motion.div>
            ))}
            {events.slice(0, 2).map((event, i) => (
              <motion.div key={event.id} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: (spots.length + i) * 0.06, type: "spring", stiffness: 300, damping: 22 }}>
                <Link href="/events" className="rame-item">
                  <span className="rame-ring">
                    <Image src={event.image} alt="" width={160} height={160} />
                  </span>
                  Event: {event.title.replace(" (contoh)", "")}
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

        <section aria-labelledby="circles-title">
          <div className="section-title" style={{ marginTop: 4 }}>
            <h2 id="circles-title">Circles buat kenalan</h2>
            <Link href="/circles">Semua circles</Link>
          </div>
          <div className="chip-row" style={{ paddingBottom: 4 }}>
            {circles.map((circle) => (
              <button key={circle.id} type="button" className={joinedCircles.has(circle.slug) ? "chip active" : "chip"} onClick={() => toggleCircle(circle.slug)} aria-pressed={joinedCircles.has(circle.slug)}>
                {circle.name}{joinedCircles.has(circle.slug) ? " · join" : ""}
              </button>
            ))}
            <Link href="/people" className="chip" style={{ display: "inline-flex", alignItems: "center" }}>Cari orang seminat</Link>
          </div>
        </section>

        {!ready ? <FeedSkeleton /> : posts.length ? (
          posts.map((post, i) => <PostCard key={post.id} post={post} index={i} />)
        ) : (
          <EmptyState title="Feed masih kosong" text="Belum ada postingan. Jadi orang pertama yang cerita soal Blok M hari ini." href="/create" action="Buat postingan pertama" />
        )}
      </div>

      <aside className="rail" aria-label="Event dan orang untuk diikuti">
        <section className="rail-card">
          <h2>Event dekat-dekat ini</h2>
          {events.map((event) => (
            <Link key={event.id} href="/events" className="rail-event">
              <strong>{event.title}</strong>
              <small><CalendarDots size={15} aria-hidden="true" /> {event.dateLabel}, {event.timeLabel}</small>
              <small><MapPin size={15} aria-hidden="true" /> {spots.find((s) => s.slug === event.spotSlug)?.name}</small>
            </Link>
          ))}
        </section>
        <section className="rail-card">
          <h2>Orang Blok M</h2>
          {profiles.filter((p) => p.username !== "kamu").slice(0, 4).map((person) => (
            <div className="people-row" key={person.id}>
              <Link href={`/profile/${person.username}`} aria-label={`Profil ${person.displayName}`}>
                <Avatar name={person.displayName} size={42} />
              </Link>
              <span>
                <Link href={`/profile/${person.username}`}><strong>@{person.username}</strong></Link>
                <small>{person.badge}{person.demo ? " · contoh" : ""}</small>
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
