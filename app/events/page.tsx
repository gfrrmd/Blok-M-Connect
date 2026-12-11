"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { CalendarDots, CheckCircle, Clock, MapPin, Users } from "@phosphor-icons/react";
import { useStore } from "@/lib/store";
import { Avatar, DemoBanner, EmptyState, PageShell } from "@/components/ui";

export default function EventsPage() {
  const { events, spots, rsvps, toggleRsvp } = useStore();
  return (
    <PageShell title="Event Blok M" intro="Meetup, gigs, jalan sore, baca bareng. RSVP di sini, ketemunya tetap langsung.">
      <DemoBanner />
      {events.length ? (
        <div className="card-grid">
          {events.map((event, i) => {
            const joined = rsvps.has(event.id);
            const spot = spots.find((s) => s.slug === event.spotSlug);
            return (
              <motion.article
                key={event.id} className="event-card"
                initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ duration: 0.4, delay: (i % 3) * 0.07 }}
              >
                <Image src={event.image} alt={event.imageAlt} width={900} height={506} sizes="(max-width: 640px) 100vw, 33vw" />
                <div className="card-body">
                  <p className="event-date"><CalendarDots size={19} weight="duotone" aria-hidden="true" /> {event.dateLabel}</p>
                  <h2>{event.title}</h2>
                  {event.demo ? <span className="demo-label" style={{ justifySelf: "start" }}>Event contoh</span> : null}
                  <p>{event.description}</p>
                  <p className="meta-line"><Clock size={18} aria-hidden="true" /> {event.timeLabel}</p>
                  {spot ? (
                    <Link href={`/spots/${spot.slug}`} className="meta-line" style={{ fontWeight: 800, color: "var(--orange-deep)", minHeight: 44 }}>
                      <MapPin size={18} weight="duotone" aria-hidden="true" /> {spot.name}
                    </Link>
                  ) : null}
                  <p className="meta-line"><Users size={18} aria-hidden="true" /> {event.attendees + (joined ? 1 : 0)} orang RSVP{event.demo ? " (angka contoh)" : ""}</p>
                  {event.attendeeUsernames.length ? (
                    <div className="attendee-list" aria-label="Siapa yang datang">
                      <strong style={{ fontSize: "0.92rem" }}>Siapa yang datang{event.demo ? " (contoh)" : ""}</strong>
                      {event.attendeeUsernames.map((username) => (
                        <Link key={username} href={`/profile/${username}`}><Avatar name={username} size={30} /> @{username}</Link>
                      ))}
                      {joined ? <span className="meta-line">Kamu juga ikut. Berani kenalan di tempat ya.</span> : null}
                    </div>
                  ) : null}
                  <div className="card-actions">
                    <button
                      type="button"
                      className={joined ? "btn btn-outline" : "btn btn-primary"}
                      onClick={() => toggleRsvp(event.id)}
                      aria-pressed={joined}
                    >
                      {joined ? <><CheckCircle size={20} weight="fill" aria-hidden="true" /> Kamu ikut</> : "Ikut event ini"}
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      ) : (
        <EmptyState title="Belum ada event" text="Kalender masih kosong. Event komunitas berikutnya akan muncul di sini." href="/spots" action="Lihat spot dulu" />
      )}
    </PageShell>
  );
}
