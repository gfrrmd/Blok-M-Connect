"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { WarningCircle } from "@phosphor-icons/react";
import { useStore } from "@/lib/store";

export function LogoMark({ size = 38 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="logo-mark" src="/brand/logo-icon.svg" alt="" width={size} height={size} draggable={false} />
  );
}

export function LogoWordmark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  if (size === "lg") {
    return (
      <span className="logo logo-lg" role="img" aria-label="Blok M Connect">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo-img logo-img-light" src="/brand/logo-horizontal-light.svg" alt="" draggable={false} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo-img logo-img-dark" src="/brand/logo-horizontal-dark.svg" alt="" draggable={false} />
      </span>
    );
  }
  return (
    <span className={`logo logo-${size}`} role="img" aria-label="Blok M Connect">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo-img" src="/brand/logo-horizontal-on-orange.svg" alt="" draggable={false} />
    </span>
  );
}

export function Avatar({ name, size = 44, src }: { name: string; size?: number; src?: string }) {
  const initials = name.replace(/\(contoh\)/g, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "M";
  if (src) {
    return (
      <span className="avatar avatar-photo" style={{ width: size, height: size }} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" width={size} height={size} />
      </span>
    );
  }
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: Math.max(12, size * 0.34) }} aria-hidden="true">
      {initials}
    </span>
  );
}

export function DemoBanner() {
  const { dataError, retryLoad } = useStore();
  if (!dataError) return null;
  return (
    <div className="banner banner-error" role="alert">
      <WarningCircle size={22} weight="duotone" aria-hidden="true" />
      <p>{dataError}</p>
      <button type="button" className="btn btn-small btn-outline" onClick={retryLoad}>Coba lagi</button>
    </div>
  );
}

export function PageShell({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <motion.div
      className="page-shell"
      initial={{ opacity: 0, x: 14 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <header className="page-head">
        <h1>{title}</h1>
        {intro ? <p>{intro}</p> : null}
      </header>
      {children}
    </motion.div>
  );
}

export function EmptyState({ title, text, href, action }: { title: string; text: string; href?: string; action?: string }) {
  return (
    <div className="empty">
      <LogoMark size={80} />
      <h2>{title}</h2>
      <p>{text}</p>
      {href && action ? <Link className="btn btn-primary" href={href}>{action}</Link> : null}
    </div>
  );
}

export function FeedSkeleton() {
  return (
    <div aria-label="Memuat konten" role="status">
      {[0, 1].map((i) => (
        <div className="skeleton-card" key={i}>
          <div className="skeleton-row"><span className="skeleton skeleton-avatar" /><span className="skeleton skeleton-line short" /></div>
          <span className="skeleton skeleton-media" />
          <span className="skeleton skeleton-line" />
          <span className="skeleton skeleton-line medium" />
        </div>
      ))}
    </div>
  );
}
