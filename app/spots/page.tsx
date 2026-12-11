"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowSquareOut, Clock, MapPin } from "@phosphor-icons/react";
import { useStore } from "@/lib/store";
import { PageShell } from "@/components/ui";

export default function SpotsPage() {
  const { spots, posts } = useStore();
  return (
    <PageShell title="Spot Blok M" intro="Tempat yang paling sering jadi alasan orang bilang: ketemu di M saja.">
      <div className="card-grid">
        {spots.map((spot, i) => (
          <motion.article
            key={spot.id} className="spot-card"
            initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            transition={{ duration: 0.4, delay: (i % 3) * 0.07 }}
          >
            <Image src={spot.image} alt={spot.imageAlt} width={900} height={506} sizes="(max-width: 640px) 100vw, 33vw" />
            <div className="card-body">
              <h2>{spot.name}</h2>
              <p className="meta-line"><MapPin size={18} weight="duotone" aria-hidden="true" /> {spot.area}</p>
              <p>{spot.description}</p>
              <p className="meta-line"><Clock size={18} aria-hidden="true" /> {spot.hours}</p>
              <div className="tag-row">{spot.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>
              <p className="muted">{posts.filter((p) => p.spotSlug === spot.slug).length} postingan terhubung</p>
              <div className="card-actions">
                <Link href={`/spots/${spot.slug}`} className="btn btn-primary btn-small">Lihat spot</Link>
                <a href={spot.mapsUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-small">
                  Buka Maps <ArrowSquareOut size={17} aria-hidden="true" />
                </a>
              </div>
            </div>
          </motion.article>
        ))}
      </div>
    </PageShell>
  );
}
