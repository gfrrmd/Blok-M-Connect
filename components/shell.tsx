"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell, CalendarDots, Compass, House, MapPin, Plus, ShieldCheck, SignIn, UserCircle, UsersThree, UserPlus,
} from "@phosphor-icons/react";
import { useStore } from "@/lib/store";
import { LogoMark } from "./ui";

const nav = [
  { href: "/", label: "Home", icon: House },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/create", label: "Posting", icon: Plus },
  { href: "/people", label: "People", icon: UserPlus },
  { href: "/circles", label: "Circles", icon: UsersThree },
  { href: "/spots", label: "Spot", icon: MapPin },
  { href: "/events", label: "Event", icon: CalendarDots },
  { href: "/notifications", label: "Notif", icon: Bell },
  { href: "/profile", label: "Profil", icon: UserCircle },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { unreadCount, toast, userEmail, isAdmin, reports } = useStore();
  const mobileNav = nav.filter((item) => ["/", "/explore", "/create", "/events", "/profile"].includes(item.href));
  const openReports = reports.filter((r) => r.status === "open").length;
  const sidebarNav = isAdmin ? [...nav, { href: "/admin", label: "Admin", icon: ShieldCheck }] : nav;

  return (
    <div className="app">
      <a className="skip-link" href="#main">Lewati ke konten utama</a>
      <aside className="sidebar">
        <Link href="/" className="brand" aria-label="Blok M Connect, ke halaman utama">
          <LogoMark />
          <span>Blok M<br /><strong>Connect</strong></span>
        </Link>
        <p className="brand-tag">People, places, and moments in Blok M.</p>
        <nav aria-label="Navigasi utama">
          {sidebarNav.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className={active ? "nav-link active" : "nav-link"} aria-current={active ? "page" : undefined}>
                {active ? <motion.span className="nav-pill" layoutId="sidebar-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} /> : null}
                <Icon size={24} weight={active ? "fill" : "regular"} aria-hidden="true" />
                <span>{item.label}</span>
                {item.href === "/notifications" && unreadCount > 0 ? <span className="badge-count">{unreadCount}</span> : null}
                {item.href === "/admin" && openReports > 0 ? <span className="badge-count">{openReports}</span> : null}
              </Link>
            );
          })}
        </nav>
        <Link href="/login" className="btn btn-outline sidebar-login">
          <SignIn size={20} aria-hidden="true" />
          {userEmail ? "Akun kamu" : "Login"}
        </Link>
        <p className="sidebar-note">Tanpa chat, tanpa DM. Ketemunya langsung di Blok M saja.</p>
      </aside>

      <div className="content-wrap">
        <header className="mobile-head">
          <Link href="/" className="brand brand-small" aria-label="Blok M Connect, ke halaman utama">
            <LogoMark size={32} />
            <span>Blok M <strong>Connect</strong></span>
          </Link>
          <div className="mobile-head-actions">
            {isAdmin ? (
              <Link href="/admin" className="icon-btn" aria-label={`Panel admin, ${openReports} laporan terbuka`}>
                <ShieldCheck size={24} weight={isActive(pathname, "/admin") ? "fill" : "regular"} aria-hidden="true" />
                {openReports > 0 ? <span className="badge-count badge-float">{openReports}</span> : null}
              </Link>
            ) : null}
            <Link href="/notifications" className="icon-btn" aria-label={`Notifikasi, ${unreadCount} belum dibaca`}>
              <Bell size={24} weight={isActive(pathname, "/notifications") ? "fill" : "regular"} aria-hidden="true" />
              {unreadCount > 0 ? <span className="badge-count badge-float">{unreadCount}</span> : null}
            </Link>
            <Link href="/login" className="icon-btn" aria-label={userEmail ? "Akun kamu" : "Login"}>
              <SignIn size={24} aria-hidden="true" />
            </Link>
          </div>
        </header>
        <main id="main" className="main">{children}</main>
        <footer className="footer">
          <p>Blok M Connect. Dibuat untuk orang yang sering bilang "ketemu di M saja".</p>
        </footer>
      </div>

      <nav className="bottom-nav" aria-label="Navigasi utama versi HP">
        {mobileNav.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          if (item.href === "/create") {
            return (
              <Link key={item.href} href={item.href} className="bottom-create" aria-label="Buat postingan" aria-current={active ? "page" : undefined}>
                <motion.span whileTap={{ scale: 0.88 }} className="bottom-create-inner">
                  <Icon size={26} weight="bold" aria-hidden="true" />
                </motion.span>
                <span>Posting</span>
              </Link>
            );
          }
          return (
            <Link key={item.href} href={item.href} className={active ? "bottom-link active" : "bottom-link"} aria-current={active ? "page" : undefined}>
              {active ? <motion.span className="bottom-pill" layoutId="bottom-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} /> : null}
              <Icon size={24} weight={active ? "fill" : "regular"} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <AnimatePresence>
        {toast ? (
          <motion.div
            className="toast" role="status"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
          >
            {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
