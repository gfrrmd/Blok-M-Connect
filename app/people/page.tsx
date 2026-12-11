"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { MagnifyingGlass, MapPin, UsersThree, UserPlus } from "@phosphor-icons/react";
import { interestOptions } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Avatar, DemoBanner, EmptyState, FeedSkeleton, PageShell } from "@/components/ui";

export default function PeoplePage() {
  const { ready, profiles, profile, following, toggleFollow, spots, onboarded } = useStore();
  const [query, setQuery] = useState("");
  const [interest, setInterest] = useState<string>("Semua");

  const people = useMemo(() => {
    const q = query.trim().toLowerCase();
    return profiles
      .filter((p) => p.username !== profile.username && p.status !== "suspended")
      .map((p) => ({ person: p, shared: p.interests.filter((i) => profile.interests.includes(i)) }))
      .filter(({ person }) => interest === "Semua" || person.interests.includes(interest))
      .filter(({ person }) => !q || `${person.username} ${person.displayName} ${person.bio} ${person.interests.join(" ")}`.toLowerCase().includes(q))
      .sort((a, b) => b.shared.length - a.shared.length);
  }, [profiles, profile, query, interest]);

  return (
    <PageShell title="Kenalan di Blok M" intro="Orang-orang dengan minat yang mirip sama kamu. Follow, balas komentarnya, lalu ketemu di event atau circle yang sama. Tanpa DM, memang sengaja.">
      <DemoBanner />
      {!onboarded ? (
        <div className="banner" role="note">
          <UsersThree size={22} weight="duotone" aria-hidden="true" />
          <p>Isi minatmu sekali, rekomendasi orang dan circle langsung lebih relevan.</p>
          <Link href="/onboarding" className="btn btn-primary btn-small">Isi minatku</Link>
        </div>
      ) : null}
      <div className="search-box">
        <MagnifyingGlass size={22} aria-hidden="true" />
        <label className="sr-only" htmlFor="people-search">Cari orang berdasarkan nama atau minat</label>
        <input id="people-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama, username, atau minat..." />
      </div>
      <div className="chip-row" role="group" aria-label="Filter minat">
        {["Semua", ...interestOptions].map((item) => (
          <button key={item} type="button" className={interest === item ? "chip active" : "chip"} onClick={() => setInterest(item)} aria-pressed={interest === item}>{item}</button>
        ))}
      </div>

      {!ready ? <FeedSkeleton /> : people.length ? (
        <div className="card-grid">
          {people.map(({ person, shared }, i) => {
            const spot = spots.find((s) => s.slug === person.favoriteSpotSlug);
            const isFollowing = following.has(person.username);
            return (
              <motion.article key={person.id} className="person-card" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.32, delay: (i % 3) * 0.05 }}>
                <div className="person-top">
                  <Link href={`/profile/${person.username}`} aria-label={`Profil ${person.displayName}`}><Avatar name={person.displayName} size={58} /></Link>
                  <div>
                    <Link href={`/profile/${person.username}`}><strong>{person.displayName}</strong></Link>
                    <p>@{person.username} · {person.badge}{person.demo ? " · contoh" : ""}</p>
                  </div>
                </div>
                <p className="muted" style={{ margin: 0 }}>{person.bio}</p>
                {shared.length ? <p className="shared-note">Minat sama: {shared.join(", ")}</p> : null}
                <div className="tag-row">{person.interests.map((item) => <span className="tag" key={item}>{item}</span>)}</div>
                {spot ? <Link href={`/spots/${spot.slug}`} className="meta-line" style={{ fontWeight: 800, color: "var(--orange-deep)", minHeight: 44 }}><MapPin size={18} weight="duotone" aria-hidden="true" /> Sering di {spot.name}</Link> : null}
                <button type="button" className={isFollowing ? "btn btn-outline full" : "btn btn-primary full"} onClick={() => toggleFollow(person.username)} aria-pressed={isFollowing}>
                  <UserPlus size={19} weight={isFollowing ? "fill" : "regular"} aria-hidden="true" />
                  {isFollowing ? "Diikuti" : "Ikuti"}
                </button>
              </motion.article>
            );
          })}
        </div>
      ) : (
        <EmptyState title="Belum ada yang cocok" text="Coba minat lain, atau kosongkan pencarian. Komunitasnya tumbuh dari orang pertama yang berani follow." href="/circles" action="Lihat circles" />
      )}
    </PageShell>
  );
}
