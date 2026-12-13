"use client";

import { use } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowSquareOut, CalendarDots, Clock, MapPin } from "@phosphor-icons/react";
import { PostCard } from "@/components/post-card";
import { DemoBanner, EmptyState, FeedSkeleton } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function SpotDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { ready, spots, posts, events } = useStore();
  const spot = spots.find((s) => s.slug === slug);
  const spotPosts = posts.filter((p) => p.spotSlug === slug);
  const spotEvents = events.filter((e) => e.spotSlug === slug && (!e.status || e.status === "approved"));

  if (!ready) return <FeedSkeleton />;
  if (!spot) {
    return <EmptyState title="Spot tidak ditemukan" text="Spot ini belum ada." href="/community?tab=spots" action="Lihat semua spot" />;
  }

  return (
    <motion.div className="page-shell" initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.32 }}>
      <Link href="/community?tab=spots" className="back-link" style={{ marginBottom: 8 }}>
        <ArrowLeft size={18} aria-hidden="true" /> Semua spot
      </Link>
      <section className="spot-hero">
        <div className="spot-hero-media">
          <Image src={spot.image} alt={spot.imageAlt} fill sizes="100vw" priority />
        </div>
        <div className="spot-hero-body">
          <h1>{spot.name}</h1>
          <p className="meta-line"><MapPin size={19} weight="duotone" aria-hidden="true" /> {spot.area}, Blok M, Jakarta Selatan</p>
          <p>{spot.description}</p>
          <p className="meta-line"><Clock size={18} aria-hidden="true" /> {spot.hours}</p>
          <div className="tag-row" style={{ margin: "12px 0" }}>{spot.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>
          <div className="card-actions">
            <a href={spot.mapsUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
              Buka di Google Maps <ArrowSquareOut size={18} aria-hidden="true" />
            </a>
            <Link href={`/create?spot=${spot.slug}`} className="btn btn-outline">Posting dari sini</Link>
          </div>
        </div>
      </section>

      <DemoBanner />

      {spotEvents.length ? (
        <>
          <div className="section-title"><h2>Event di sini</h2><Link href="/community?tab=events">Semua event</Link></div>
          <div className="card-grid">
            {spotEvents.map((event) => (
              <article className="event-card" key={event.id}>
                <div className="card-body">
                  <p className="event-date"><CalendarDots size={19} weight="duotone" aria-hidden="true" /> {event.dateLabel}</p>
                  <h3>{event.title}</h3>
                  <p>{event.description}</p>
                  <Link href="/community?tab=events" className="btn btn-outline btn-small">Lihat dan RSVP</Link>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : null}

      <div className="section-title"><h2>Postingan dari spot ini</h2></div>
      {spotPosts.length ? (
        <div className="feed-column" style={{ maxWidth: 640 }}>
          {spotPosts.map((post, i) => <PostCard key={post.id} post={post} index={i} />)}
        </div>
      ) : (
        <EmptyState title="Belum ada postingan" text="Jadi yang pertama posting di sini." href={`/create?spot=${spot.slug}`} action="Buat postingan" />
      )}
    </motion.div>
  );
}
