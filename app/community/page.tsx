"use client";

import { Suspense, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowSquareOut,
  CalendarDots,
  Check,
  Clock,
  MagnifyingGlass,
  MapPin,
  Plus,
  Users,
} from "@phosphor-icons/react";
import { categories, interestOptions, type Category } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Avatar, DemoBanner, EmptyState, FeedSkeleton, VerifiedBadge } from "@/components/ui";

const tabs = [
  { id: "spots", label: "Spot" },
  { id: "circles", label: "Circles" },
  { id: "people", label: "People" },
  { id: "events", label: "Event" },
] as const;

type CommunityTab = (typeof tabs)[number]["id"];

function isCommunityTab(value: string | null): value is CommunityTab {
  return tabs.some((tab) => tab.id === value);
}

function CommunityInner() {
  const params = useSearchParams();
  const tabParam = params.get("tab");
  const tab: CommunityTab = isCommunityTab(tabParam) ? tabParam : "spots";
  const {
    ready,
    spots,
    posts,
    circles,
    joinedCircles,
    toggleCircle,
    profiles,
    profile,
    following,
    toggleFollow,
    onboarded,
    events,
    rsvps,
    toggleRsvp,
    isGuest,
    submitEvent,
    submitCircle,
  } = useStore();
  const [eventForm, setEventForm] = useState<{ title: string; description: string; spotSlug: string; startsAt: string } | null>(null);
  const [circleForm, setCircleForm] = useState<{ name: string; interest: string; description: string; category: Category; spotSlug: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState("");
  const [peopleQuery, setPeopleQuery] = useState("");
  const [peopleInterest, setPeopleInterest] = useState("Semua");

  const sortedCircles = useMemo(
    () =>
      [...circles].sort((a, b) => {
        const score = (circle: typeof a) => (profile.interests.includes(circle.interest) ? 1 : 0);
        return score(b) - score(a);
      }),
    [circles, profile.interests],
  );

  const people = useMemo(() => {
    const q = peopleQuery.trim().toLowerCase();
    return profiles
      .filter((person) => person.username !== profile.username && person.status !== "suspended")
      .map((person) => ({
        person,
        shared: person.interests.filter((interest) => profile.interests.includes(interest)),
      }))
      .filter(({ person }) => peopleInterest === "Semua" || person.interests.includes(peopleInterest))
      .filter(
        ({ person }) =>
          !q ||
          `${person.username} ${person.displayName} ${person.bio} ${person.interests.join(" ")}`
            .toLowerCase()
            .includes(q),
      )
      .sort((a, b) => b.shared.length - a.shared.length);
  }, [peopleInterest, peopleQuery, profile.interests, profile.username, profiles]);

  return (
    <div className="community-wrap">
      <header className="community-head">
        <h1>Community</h1>
        <nav className="community-tabs" aria-label="Bagian Community">
          {tabs.map((item) => (
            <Link
              key={item.id}
              href={`/community?tab=${item.id}`}
              scroll={false}
              className={tab === item.id ? "community-tab active" : "community-tab"}
              aria-current={tab === item.id ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <DemoBanner />

      {tab === "spots" ? (
        <section className="spot-card-grid" aria-label="Daftar spot Blok M">
          {spots.map((spot, index) => {
            const postCount = posts.filter((post) => post.spotSlug === spot.slug).length;
            return (
              <motion.article
                key={spot.id}
                className="spot-mini-card"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(index, 6) * 0.03 }}
              >
                <Link href={`/spots/${spot.slug}`} className="spot-mini-media" aria-label={`Lihat ${spot.name}`}>
                  <Image src={spot.image} alt={spot.imageAlt} fill sizes="(max-width: 767px) 100vw, 440px" />
                </Link>
                <div className="spot-mini-body">
                  <h2><Link href={`/spots/${spot.slug}`}>{spot.name}</Link></h2>
                  <p className="spot-mini-area">
                    <MapPin size={17} aria-hidden="true" /> {spot.area}
                  </p>
                  <p className="spot-mini-description">{spot.description}</p>
                  <p className="spot-mini-hours">
                    <Clock size={17} aria-hidden="true" /> {spot.hours}
                  </p>
                  {spot.tags.length ? (
                    <div className="spot-mini-tags" aria-label={`Tag ${spot.name}`}>
                      {spot.tags.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}
                    </div>
                  ) : null}
                  <p className="spot-mini-count">{postCount} postingan terhubung</p>
                  <div className="spot-mini-actions">
                    <Link href={`/spots/${spot.slug}`} className="spot-mini-primary">Lihat spot</Link>
                    <a
                      href={spot.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="spot-mini-maps"
                      aria-label={`Buka ${spot.name} di Maps`}
                    >
                      Buka Maps <ArrowSquareOut size={16} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </section>
      ) : null}

      {tab === "circles" ? (
        <section className="community-list" aria-label="Daftar circles">
          <div className="community-create-row">
            {isGuest ? (
              <Link href="/login" className="btn btn-primary"><Plus size={18} weight="bold" aria-hidden="true" /> Buat circle</Link>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => { setFormError(""); setCircleForm({ name: "", interest: "", description: "", category: "Nongkrong", spotSlug: spots[0]?.slug ?? "" }); }}>
                <Plus size={18} weight="bold" aria-hidden="true" /> Buat circle
              </button>
            )}
          </div>
          {circleForm ? (
            <form
              className="panel admin-form"
              onSubmit={async (e) => {
                e.preventDefault();
                setSending(true); setFormError("");
                try { await submitCircle(circleForm); setCircleForm(null); }
                catch (err) { setFormError(err instanceof Error ? err.message : "Pengajuan gagal terkirim."); }
                finally { setSending(false); }
              }}
            >
              <h2 style={{ marginTop: 0 }}>Ajukan circle baru</h2>
              <p className="muted">Circle kamu tampil untuk semua orang setelah disetujui admin.</p>
              <div className="field"><label htmlFor="submit-circle-name">Nama circle</label>
                <input id="submit-circle-name" value={circleForm.name} onChange={(e) => setCircleForm({ ...circleForm, name: e.target.value })} required maxLength={80} /></div>
              <div className="field"><label htmlFor="submit-circle-interest">Minat utama</label>
                <input id="submit-circle-interest" value={circleForm.interest} onChange={(e) => setCircleForm({ ...circleForm, interest: e.target.value })} required maxLength={40} placeholder="Contoh: Kopi" /></div>
              <div className="field"><label htmlFor="submit-circle-desc">Deskripsi</label>
                <textarea id="submit-circle-desc" value={circleForm.description} onChange={(e) => setCircleForm({ ...circleForm, description: e.target.value })} maxLength={400} /></div>
              <div className="field"><label htmlFor="submit-circle-category">Kategori</label>
                <select id="submit-circle-category" value={circleForm.category} onChange={(e) => setCircleForm({ ...circleForm, category: e.target.value as Category })}>
                  {categories.map((item) => <option key={item} value={item}>{item}</option>)}
                </select></div>
              <div className="field"><label htmlFor="submit-circle-spot">Spot markas</label>
                <select id="submit-circle-spot" value={circleForm.spotSlug} onChange={(e) => setCircleForm({ ...circleForm, spotSlug: e.target.value })}>
                  {spots.map((spot) => <option key={spot.id} value={spot.slug}>{spot.name}</option>)}
                </select></div>
              {formError ? <p className="form-error" role="alert">{formError}</p> : null}
              <div className="card-actions">
                <button type="submit" className="btn btn-primary" disabled={sending}>{sending ? "Mengirim..." : "Kirim pengajuan"}</button>
                <button type="button" className="btn btn-outline" onClick={() => setCircleForm(null)}>Batal</button>
              </div>
            </form>
          ) : null}
          {!sortedCircles.length ? (
            <EmptyState title="Belum ada circle" text="Circle komunitas akan muncul di sini. Ajukan circle pertamamu." />
          ) : null}
          {sortedCircles.map((circle, index) => {
            const joined = joinedCircles.has(circle.slug);
            const spot = spots.find((item) => item.slug === circle.spotSlug);
            const relevant = profile.interests.includes(circle.interest);
            return (
              <motion.article
                key={circle.id}
                className="community-row"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(index, 6) * 0.03 }}
              >
                <Link href={`/circles/${circle.slug}`} className="community-row-main">
                  <span className="community-initial" aria-hidden="true">
                    {circle.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="community-copy">
                    <strong>
                      {circle.name}
                      {circle.status === "pending" ? <em className="community-inline-label">Menunggu persetujuan</em> : null}
                      {circle.status === "rejected" ? <em className="community-inline-label">Ditolak</em> : null}
                      {relevant && (!circle.status || circle.status === "approved") ? <em className="community-inline-label">Sesuai minatmu</em> : null}
                    </strong>
                    <small>
                      {circle.interest} · {circle.memberUsernames.length + (joined ? 1 : 0)} anggota
                      {circle.demo ? " (contoh)" : ""}
                      {spot ? ` · ${spot.name}` : ""}
                    </small>
                    <span>{circle.description}</span>
                  </span>
                </Link>
                <button
                  type="button"
                  className={joined ? "community-action joined" : "community-action"}
                  onClick={() => toggleCircle(circle.slug)}
                  aria-pressed={joined}
                  disabled={Boolean(circle.status && circle.status !== "approved")}
                >
                  {joined ? (
                    <>
                      <Check size={15} weight="bold" aria-hidden="true" /> Join
                    </>
                  ) : (
                    "Join"
                  )}
                </button>
              </motion.article>
            );
          })}
        </section>
      ) : null}

      {tab === "people" ? (
        <section aria-label="Daftar people">
          {!onboarded && !isGuest ? (
            <div className="community-note">
              <p>Isi minatmu supaya rekomendasi orang lebih relevan.</p>
              <Link href="/onboarding">Isi minatku</Link>
            </div>
          ) : null}
          <div className="search-box community-search">
            <MagnifyingGlass size={21} aria-hidden="true" />
            <label className="sr-only" htmlFor="community-people-search">
              Cari orang berdasarkan nama atau minat
            </label>
            <input
              id="community-people-search"
              type="search"
              value={peopleQuery}
              onChange={(event) => setPeopleQuery(event.target.value)}
              placeholder="Cari nama, @username, atau minat"
            />
          </div>
          <div className="chip-row community-chip-row" role="group" aria-label="Filter minat">
            {["Semua", ...interestOptions].map((item) => (
              <button
                key={item}
                type="button"
                className={peopleInterest === item ? "chip active" : "chip"}
                onClick={() => setPeopleInterest(item)}
                aria-pressed={peopleInterest === item}
              >
                {item}
              </button>
            ))}
          </div>

          {!ready ? (
            <FeedSkeleton />
          ) : people.length ? (
            <div className="community-list">
              {people.map(({ person, shared }, index) => {
                const spot = spots.find((item) => item.slug === person.favoriteSpotSlug);
                const isFollowing = following.has(person.username);
                return (
                  <motion.article
                    key={person.id}
                    className="community-row"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: Math.min(index, 6) * 0.03 }}
                  >
                    <Link href={`/profile/${person.username}`} className="community-row-main">
                      <Avatar name={person.displayName} src={person.avatarUrl} size={52} />
                      <span className="community-copy">
                        <strong><span className="name-text">{person.displayName}</span>{person.role === "admin" ? <VerifiedBadge size={15} /> : null}</strong>
                        <small>
                          @{person.username}{person.badge && person.badge !== "Anak M" ? ` · ${person.badge}` : ""}
                          {person.demo ? " · contoh" : ""}
                        </small>
                        <span>
                          {shared.length
                            ? `Minat sama: ${shared.join(", ")}`
                            : person.interests.slice(0, 3).join(" · ")}
                          {spot ? ` · ${spot.name}` : ""}
                        </span>
                      </span>
                    </Link>
                    <button
                      type="button"
                      className={isFollowing ? "community-action joined" : "community-action"}
                      onClick={() => toggleFollow(person.username)}
                      aria-pressed={isFollowing}
                    >
                      {isFollowing ? "Diikuti" : "Ikuti"}
                    </button>
                  </motion.article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="Belum ada yang cocok"
              text="Coba minat atau kata lain."
              href="/community?tab=circles"
              action="Lihat circles"
            />
          )}
        </section>
      ) : null}

      {tab === "events" ? (
        <section className="community-list" aria-label="Daftar event">
          <div className="community-create-row">
            {isGuest ? (
              <Link href="/login" className="btn btn-primary"><Plus size={18} weight="bold" aria-hidden="true" /> Buat event</Link>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => { setFormError(""); setEventForm({ title: "", description: "", spotSlug: spots[0]?.slug ?? "", startsAt: "" }); }}>
                <Plus size={18} weight="bold" aria-hidden="true" /> Buat event
              </button>
            )}
          </div>
          {eventForm ? (
            <form
              className="panel admin-form"
              onSubmit={async (e) => {
                e.preventDefault();
                setSending(true); setFormError("");
                try {
                  const when = eventForm.startsAt ? new Date(eventForm.startsAt) : null;
                  await submitEvent({
                    title: eventForm.title, description: eventForm.description, spotSlug: eventForm.spotSlug,
                    startsAt: eventForm.startsAt || undefined,
                    dateLabel: when ? when.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }) : "",
                    timeLabel: when ? when.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "",
                  });
                  setEventForm(null);
                } catch (err) { setFormError(err instanceof Error ? err.message : "Pengajuan gagal terkirim."); }
                finally { setSending(false); }
              }}
            >
              <h2 style={{ marginTop: 0 }}>Ajukan event baru</h2>
              <p className="muted">Event kamu tampil untuk semua orang setelah disetujui admin.</p>
              <div className="field"><label htmlFor="submit-event-title">Judul event</label>
                <input id="submit-event-title" value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} required maxLength={100} /></div>
              <div className="field"><label htmlFor="submit-event-desc">Deskripsi</label>
                <textarea id="submit-event-desc" value={eventForm.description} onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })} maxLength={500} /></div>
              <div className="field"><label htmlFor="submit-event-spot">Spot</label>
                <select id="submit-event-spot" value={eventForm.spotSlug} onChange={(e) => setEventForm({ ...eventForm, spotSlug: e.target.value })}>
                  {spots.map((spot) => <option key={spot.id} value={spot.slug}>{spot.name}</option>)}
                </select></div>
              <div className="field"><label htmlFor="submit-event-when">Tanggal dan jam mulai</label>
                <input id="submit-event-when" type="datetime-local" value={eventForm.startsAt} onChange={(e) => setEventForm({ ...eventForm, startsAt: e.target.value })} required /></div>
              {formError ? <p className="form-error" role="alert">{formError}</p> : null}
              <div className="card-actions">
                <button type="submit" className="btn btn-primary" disabled={sending}>{sending ? "Mengirim..." : "Kirim pengajuan"}</button>
                <button type="button" className="btn btn-outline" onClick={() => setEventForm(null)}>Batal</button>
              </div>
            </form>
          ) : null}
          {events.length ? events.map((event, index) => {
              const joined = rsvps.has(event.id);
              const spot = spots.find((item) => item.slug === event.spotSlug);
              return (
                <motion.article
                  key={event.id}
                  className="community-row community-event-row"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: Math.min(index, 6) * 0.03 }}
                >
                  <span className="community-thumb">
                    <Image src={event.image} alt={event.imageAlt} fill sizes="76px" />
                  </span>
                  <span className="community-copy">
                    <small>
                      <CalendarDots size={14} aria-hidden="true" /> {event.dateLabel}
                    </small>
                    <strong>
                      {event.title}
                      {event.status === "pending" ? <em className="community-inline-label">Menunggu persetujuan</em> : null}
                      {event.status === "rejected" ? <em className="community-inline-label">Ditolak</em> : null}
                    </strong>
                    <span>{event.description}</span>
                    <em>
                      {spot ? (
                        <Link href={`/spots/${spot.slug}`}>
                          <MapPin size={13} aria-hidden="true" /> {spot.name}
                        </Link>
                      ) : null}
                      <span>
                        <Clock size={13} aria-hidden="true" /> {event.timeLabel}
                      </span>
                      <span>
                        <Users size={13} aria-hidden="true" /> {event.attendees + (joined ? 1 : 0)} RSVP
                        {event.demo ? " (contoh)" : ""}
                      </span>
                    </em>
                  </span>
                  <button
                    type="button"
                    className={joined ? "community-action joined" : "community-action"}
                    onClick={() => toggleRsvp(event.id)}
                    aria-pressed={joined}
                    disabled={Boolean(event.status && event.status !== "approved")}
                  >
                    {joined ? (
                      <>
                        <Check size={15} weight="bold" aria-hidden="true" /> Ikut
                      </>
                    ) : (
                      "Ikut"
                    )}
                  </button>
                </motion.article>
              );
            }) : (
            <EmptyState
              title="Belum ada event"
              text="Event berikutnya muncul di sini. Ajukan event pertamamu."
              href="/community?tab=spots"
              action="Lihat spot dulu"
            />
          )}
        </section>
      ) : null}
    </div>
  );
}

export default function CommunityPage() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <CommunityInner />
    </Suspense>
  );
}
