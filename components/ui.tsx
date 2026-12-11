"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { WarningCircle } from "@phosphor-icons/react";
import { useStore } from "@/lib/store";

export function LogoMark({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Logo Blok M Connect">
      <path d="M6 40V22c0-7 4-12 10-12 4.5 0 7.5 2.4 8 6 .5-3.6 3.5-6 8-6 6 0 10 5 10 12v18" fill="none" stroke="#E85D04" strokeWidth="6" strokeLinecap="round" />
      <circle cx="24" cy="38" r="3.4" fill="#26160D" />
    </svg>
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
  const { isDemoMode, supabaseConnected, dataError, retryLoad } = useStore();
  if (dataError) {
    return (
      <div className="banner banner-error" role="alert">
        <WarningCircle size={22} weight="duotone" aria-hidden="true" />
        <p>{dataError}</p>
        <button type="button" className="btn btn-small btn-outline" onClick={retryLoad}>Coba lagi</button>
      </div>
    );
  }
  if (!isDemoMode) return null;
  return (
    <div className="banner" role="note">
      <span className="demo-dot" aria-hidden="true" />
      <p>
        {supabaseConnected
          ? "Supabase tersambung, tapi belum ada postingan asli. Yang tampil di bawah adalah data contoh berlabel."
          : "Mode demo: data contoh berlabel, interaksi tersimpan lokal di browser ini. Isi env Supabase untuk mode live."}
      </p>
    </div>
  );
}

export function PageShell({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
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
      <LogoMark size={44} />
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
