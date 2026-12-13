"use client";

import { Suspense, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { categories, type Category } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Avatar, DemoBanner, EmptyState, FeedSkeleton, VerifiedBadge } from "@/components/ui";
import { VideoThumbnail } from "@/components/video-media";

function ExploreInner() {
  const params = useSearchParams();
  const { ready, posts, spots, profiles } = useStore();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState<Category | "Semua">("Semua");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      const spot = spots.find((s) => s.slug === post.spotSlug);
      const matchCategory = category === "Semua" || post.category === category;
      const haystack = `${post.caption} ${post.username} ${post.category} ${spot?.name ?? ""}`.toLowerCase();
      return matchCategory && (!q || haystack.includes(q));
    });
  }, [posts, spots, query, category]);

  const peopleResults = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^@/, "");
    if (!q) return [];
    return profiles.filter((person) =>
      person.username.toLowerCase().includes(q) ||
      person.displayName.toLowerCase().includes(q),
    ).slice(0, 12);
  }, [profiles, query]);

  const spotResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return spots.filter((spot) =>
      spot.name.toLowerCase().includes(q) || spot.area.toLowerCase().includes(q),
    ).slice(0, 6);
  }, [spots, query]);

  return (
    <div className="explore-wrap">
      <DemoBanner />
      <div className="explore-head">
      <div className="search-box">
        <MagnifyingGlass size={22} aria-hidden="true" />
        <label className="sr-only" htmlFor="explore-search">Cari postingan, orang, atau spot</label>
        <input id="explore-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari postingan, spot, atau @username" />
      </div>
      <div className="chip-row" role="group" aria-label="Filter kategori">
        {(["Semua", ...categories] as const).map((item) => (
          <button key={item} type="button" className={category === item ? "chip active" : "chip"} onClick={() => setCategory(item)} aria-pressed={category === item}>
            {item}
          </button>
        ))}
      </div>
      </div>

      {!ready ? <FeedSkeleton /> : (
        <>
          {peopleResults.length ? (
            <section className="explore-people" aria-label="Hasil orang">
              <h2 className="explore-section-title">Orang</h2>
              <div className="community-list">
                {peopleResults.map((person) => (
                  <article key={person.id} className="community-row">
                    <Link href={`/profile/${person.username}`} className="community-row-main">
                      <Avatar name={person.displayName} src={person.avatarUrl} size={52} />
                      <span className="community-copy">
                        <strong><span className="name-text">{person.displayName}</span>{(person.role === "admin" || person.verified) ? <VerifiedBadge size={15} /> : null}</strong>
                        <small>@{person.username}</small>
                        {person.bio ? <span>{person.bio}</span> : null}
                      </span>
                    </Link>
                  </article>
                ))}
              </div>
            </section>
          ) : null}
          {spotResults.length ? (
            <section className="explore-people" aria-label="Hasil spot">
              <h2 className="explore-section-title">Spot</h2>
              <div className="community-list">
                {spotResults.map((spot) => (
                  <article key={spot.id} className="community-row">
                    <Link href={`/spots/${spot.slug}`} className="community-row-main">
                      <span className="community-copy">
                        <strong><span className="name-text">{spot.name}</span></strong>
                        <small>{spot.area}</small>
                      </span>
                    </Link>
                  </article>
                ))}
              </div>
            </section>
          ) : null}
          {results.length ? (
        <motion.div className="explore-grid" layout>
          <AnimatePresence mode="popLayout">
            {results.map((post, i) => (
              <motion.div
                key={post.id} layout
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.2, delay: Math.min(i, 8) * 0.025 }}
              >
                <Link href={`/post/${encodeURIComponent(post.id)}`} className="explore-tile" aria-label={`Postingan ${post.category} di ${spots.find((s) => s.slug === post.spotSlug)?.name ?? "Blok M"} oleh @${post.username}: ${post.caption}`}>
                  {post.mediaType === "video" ? (
                    <VideoThumbnail
                      src={post.image}
                      alt={post.imageAlt}
                      durationSeconds={post.videoDurationSeconds}
                      trimStartSeconds={post.videoTrimStartSeconds}
                      trimEndSeconds={post.videoTrimEndSeconds}
                      framing={{ focusX: post.videoFocusX, focusY: post.videoFocusY, zoom: post.videoZoom }}
                    />
                  ) : (
                    <Image src={post.image} alt={post.imageAlt} width={640} height={640} sizes="(max-width: 640px) 33vw, 320px" />
                  )}
                  <span className="explore-caption">{post.category}</span>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
          ) : peopleResults.length || spotResults.length ? null : (
        query.trim() ? (
        <EmptyState
          title="Tidak ketemu"
          text={`Belum ada hasil untuk "${query.trim()}"${category !== "Semua" ? ` di kategori ${category}` : ""}. Coba nama orang, @username, spot, atau kata yang lebih umum.`}
        />
        ) : category !== "Semua" ? (
        <EmptyState
          title={`Belum ada postingan ${category}`}
          text={`Postingan kategori ${category} akan tampil di sini. Cari orang, @username, atau spot Blok M di atas.`}
        />
        ) : (
        <EmptyState
          title="Belum ada postingan"
          text="Cari orang, @username, atau spot Blok M di atas. Postingan komunitas akan tampil di sini."
        />
        )
          )}
        </>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <ExploreInner />
    </Suspense>
  );
}
