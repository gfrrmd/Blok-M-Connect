"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CalendarDots, ChatCircle, CheckCircle, Heart, UserPlus } from "@phosphor-icons/react";
import { useStore } from "@/lib/store";
import { Avatar, DemoBanner, EmptyState, PageShell, VerifiedBadge } from "@/components/ui";

const icons = { like: Heart, comment: ChatCircle, follow: UserPlus, event: CalendarDots };

export default function NotificationsPage() {
  const { notifications, unreadCount, markAllNotificationsRead, showToast } = useStore();
  return (
    <PageShell title="Notifikasi">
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
              const unread = !item.isRead;
              return (
                <motion.div key={item.id} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 10) * 0.04, duration: 0.2 }}>
                  <Link href={item.href} className={unread ? "notif-item unread" : "notif-item"} aria-label={unread ? `Belum dibaca: ${item.text}` : item.text}>
                    {item.actorUsername ? (
                      <span className="notif-avatar">
                        <Avatar name={item.actorDisplayName ?? item.actorUsername} src={item.actorAvatarUrl} size={40} />
                        <span className="notif-kind-badge"><Icon size={11} weight="fill" aria-hidden="true" /></span>
                      </span>
                    ) : (
                      <span className="notif-icon"><Icon size={20} weight="regular" aria-hidden="true" /></span>
                    )}
                    <span className="notif-copy">
                      <p>
                        {item.actorUsername ? (
                          <>
                            <strong className="notif-actor">
                              <span className="name-text">{item.actorDisplayName ?? item.actorUsername}</span>
                              {(item.actorRole === "admin" || item.actorVerified) ? <VerifiedBadge size={14} /> : null}
                            </strong>{" "}
                            @{item.actorUsername} {item.body}
                          </>
                        ) : item.text}
                      </p>
                      <small>{item.timeLabel}{item.demo ? " · data contoh" : ""}</small>
                    </span>
                    {unread ? <span className="notif-dot" aria-hidden="true" /> : null}
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </>
      ) : (
        <EmptyState
          title="Tidak ada notifikasi"
          text="Follow, like, komentar, dan balasan komentar untukmu muncul di sini."
          href="/" action="Balik ke feed"
        />
      )}
    </PageShell>
  );
}
