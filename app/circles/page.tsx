"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle, MapPin, UsersThree } from "@phosphor-icons/react";
import { useStore } from "@/lib/store";
import { Avatar, DemoBanner, PageShell } from "@/components/ui";

export default function CirclesPage() {
  const { circles, joinedCircles, toggleCircle, spots, profile, profiles } = useStore();
  const sorted = [...circles].sort((a, b) => {
    const score = (c: typeof a) => (profile.interests.includes(c.interest) ? 1 : 0);
    return score(b) - score(a);
  });
  return (
    <PageShell title="Circles">
      <DemoBanner />
      <div className="card-grid">
        {sorted.map((circle, i) => {
          const joined = joinedCircles.has(circle.slug);
          const spot = spots.find((s) => s.slug === circle.spotSlug);
          const relevant = profile.interests.includes(circle.interest);
          return (
            <motion.article key={circle.id} className="person-card" initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.32, delay: (i % 3) * 0.05 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "start" }}>
                <h2 style={{ margin: 0, fontWeight: 750 }}>{circle.name}</h2>
                {relevant ? <span className="demo-label">Sesuai minatmu</span> : null}
              </div>
              <p className="muted" style={{ margin: 0 }}>{circle.description}</p>
              <div className="tag-row"><span className="tag">{circle.interest}</span><span className="tag">{circle.category}</span>{circle.demo ? <span className="tag">Contoh</span> : null}</div>
              <div className="member-stack" aria-label={`${circle.memberUsernames.length + (joined ? 1 : 0)} anggota`}>
                {circle.memberUsernames.slice(0, 4).map((username) => <Avatar key={username} name={profiles.find((p) => p.username === username)?.displayName ?? username} size={34} />)}
                <span className="member-count"><UsersThree size={17} aria-hidden="true" /> {circle.memberUsernames.length + (joined ? 1 : 0)} anggota{circle.demo ? " (contoh)" : ""}</span>
              </div>
              {spot ? <Link href={`/spots/${spot.slug}`} className="meta-line" style={{ fontWeight: 800, minHeight: 44 }}><MapPin size={18} weight="duotone" aria-hidden="true" /> Basis: {spot.name}</Link> : null}
              <div className="card-actions">
                <Link href={`/circles/${circle.slug}`} className="btn btn-outline">Lihat circle</Link>
                <button type="button" className={joined ? "btn btn-outline" : "btn btn-primary"} onClick={() => toggleCircle(circle.slug)} aria-pressed={joined}>
                  {joined ? <><CheckCircle size={19} weight="fill" aria-hidden="true" /> Sudah join</> : "Join circle"}
                </button>
              </div>
            </motion.article>
          );
        })}
      </div>
    </PageShell>
  );
}
