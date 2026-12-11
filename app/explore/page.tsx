"use client";

import { Suspense, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { MagnifyingGlass, MapPin, UserCircle, UsersThree } from "@phosphor-icons/react";
import { categories, type Category } from "@/lib/data";
import { useStore } from "@/lib/store";
import { DemoBanner, EmptyState, FeedSkeleton } from "@/components/ui";

function ExploreInner() {
  const params = useSearchParams();
  const { ready, posts, spots } = useStore();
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

  return (
    <div className="explore-wrap">
      <DemoBanner />
      <div className="explore-head">
      <div className="search-box">
        <MagnifyingGlass size={22} aria-hidden="true" />
        <label className="sr-only" htmlFor="explore-search">Cari postingan, orang, atau spot</label>
        <input id="explore-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari sate, kopi, Melawai, @username..." />
      </div>
      <div className="chip-row" role="group" aria-label="Filter kategori">
        {(["Semua", ...categories] as const).map((item) => (
          <button key={item} type="button" className={category === item ? "chip active" : "chip"} onClick={() => setCategory(item)} aria-pressed={category === item}>
            {item}
          </button>
        ))}
      </div>
      <nav className="explore-shortcuts" aria-label="Jelajahi Blok M">
        <Link href="/spots" className="explore-shortcut">
          <span className="explore-shortcut-icon"><MapPin size={21} weight="duotone" aria-hidden="true" /></span>
          <strong>Spot</strong>
          <small>Tempat nongkrong</small>
        </Link>
        <Link href="/circles" className="explore-shortcut">
          <span className="explore-shortcut-icon"><UsersThree size={21} weight="duotone" aria-hidden="true" /></span>
          <strong>Circles</strong>
          <small>Komunitas minat</small>
        </Link>
        <Link href="/people" className="explore-shortcut">
          <span className="explore-shortcut-icon"><UserCircle size={21} weight="duotone" aria-hidden="true" /></span>
          <strong>People</strong>
          <small>Kenalan baru</small>
        </Link>
      </nav>
      </div>

      {!ready ? <FeedSkeleton /> : results.length ? (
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
                  <Image src={post.image} alt={post.imageAlt} width={640} height={640} sizes="(max-width: 640px) 33vw, 320px" />
                  <span className="explore-caption">{post.category}</span>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <EmptyState
          title="Tidak ketemu"
          text={`Belum ada hasil untuk "${query}"${category !== "Semua" ? ` di kategori ${category}` : ""}. Coba kata yang lebih umum, misalnya kopi atau Melawai.`}
        />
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
