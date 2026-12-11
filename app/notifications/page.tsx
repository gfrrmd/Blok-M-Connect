"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CalendarDots, ChatCircle, CheckCircle, Heart, UserPlus } from "@phosphor-icons/react";
import { useStore } from "@/lib/store";
import { DemoBanner, EmptyState, PageShell } from "@/components/ui";

const icons = { like: Heart, comment: ChatCircle, follow: UserPlus, event: CalendarDots };

export default function NotificationsPage() {
  const { notifications, unreadCount, markAllNotificationsRead, showToast } = useStore();
  return (
    <PageShell title="Notifikasi" intro="Like, komentar, follower baru, dan pengingat event. Tidak ada chat yang menunggu dibalas.">
      <DemoBanner />
      {notifications.length ? (
        <>
          <div className="section-title" style={{ marginTop: 0 }}>
            <h2>{unreadCount ? `${unreadCount} belum dibaca` : "Semua sudah dibaca"}</h2>
            <button
              type="button" className="btn btn-outline btn-small" disabled={!unreadCount}
              onClick={() => { markAllNotificationsRead(); showToast("Semua notifikasi ditandai sudah dibaca."); }}
            >
              <CheckCircle size={18} aria-hidden="true" /> Tandai semua dibaca
            </button>
          </div>
          <div className="notif-list">
            {notifications.map((item, i) => {
              const Icon = icons[item.kind];
              return (
                <motion.div key={item.id} initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06, duration: 0.3 }}>
                  <Link href={item.href} className="notif-item">
                    <span className="notif-icon"><Icon size={23} weight="duotone" aria-hidden="true" /></span>
                    <span>
                      <p>{item.text}</p>
                      <small>{item.timeLabel}{item.demo ? " · data contoh" : ""}</small>
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </>
      ) : (
        <EmptyState title="Tidak ada notifikasi" text="Kalau ada yang like atau komentar, kabarnya muncul di sini." href="/" action="Balik ke feed" />
      )}
    </PageShell>
  );
}
