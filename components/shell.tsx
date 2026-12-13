"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell, Compass, House, Plus, ShieldCheck, SignIn, UserCircle,
} from "@phosphor-icons/react";
import { useStore } from "@/lib/store";
import { LogoMark, LogoWordmark } from "./ui";
import { ReportProvider } from "./report-button";
import { ConfirmProvider } from "./confirm-dialog";

const nav = [
  { href: "/", label: "Home", icon: House },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/create", label: "Posting", icon: Plus },
  { href: "/community", label: "Community", icon: null },
  { href: "/profile", label: "Profil", icon: UserCircle },
] as const;

const COMMUNITY_PATHS = ["/community", "/spots", "/circles", "/people", "/events"];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/community") {
    return COMMUNITY_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavIcon({ href, active, size }: { href: string; active: boolean; size: number }) {
  if (href === "/community") {
    return (
      <span className={active ? "community-nav-icon active" : "community-nav-icon"} style={{ width: size, height: size }} aria-hidden="true">
        <LogoMark size={Math.round(size * 1.78)} />
      </span>
    );
  }
  const item = nav.find((entry) => entry.href === href);
  const Icon = item?.icon ?? House;
  return <Icon size={size} weight={active ? "fill" : "regular"} aria-hidden="true" />;
}

// Swipe menu utama sengaja melewati Posting; halaman itu hanya dibuka dari tombol tengah.
const SWIPE_ORDER = ["/", "/explore", "/community", "/profile"];

// Sentuhan yang dimulai di elemen ini tidak boleh memicu swipe menu:
// kolom isian, slider, cropper, modal, story viewer, menu pop, video,
// zona swipe tab profil, dan semua wadah yang bisa digeser horizontal.
function swipeBlocked(target: EventTarget | null, boundary: HTMLElement) {
  let el = target instanceof HTMLElement ? target : null;
  while (el && el !== boundary) {
    if (el.closest("input, textarea, select, [contenteditable], video, [data-no-swipe], .cropper, .modal-backdrop, .story-viewer-backdrop, .post-menu-pop, [role='dialog']")) return true;
    if (el.scrollWidth > el.clientWidth + 4) {
      const overflowX = getComputedStyle(el).overflowX;
      if (overflowX === "auto" || overflowX === "scroll") return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { unreadCount, toast, userEmail, isAdmin, reports, isDemoMode, isGuest, pendingApprovals } = useStore();

  // Arah animasi halaman mengikuti urutan menu: maju masuk dari kanan, mundur dari kiri.
  const prevPath = useRef(pathname);
  const pageDir = useRef(0);
  if (prevPath.current !== pathname) {
    const from = SWIPE_ORDER.indexOf(prevPath.current);
    const to = SWIPE_ORDER.indexOf(pathname);
    pageDir.current = from >= 0 && to >= 0 ? Math.sign(to - from) : 0;
    prevPath.current = pathname;
  }

  const touchStart = useRef<{ x: number; y: number; t: number } | null>(null);
  const suppressClickUntil = useRef(0);

  const onTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStart.current = null;
    if (e.touches.length !== 1) return;
    if (!SWIPE_ORDER.includes(pathname)) return;
    if (window.innerWidth >= 1024) return;
    if (swipeBlocked(e.target, e.currentTarget)) return;
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY, t: Date.now() };
  };

  const onTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || e.changedTouches.length !== 1) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Date.now() - start.t > 600) return;
    // Harus jelas horizontal dan cukup jauh supaya scroll vertikal dan klik aman.
    if (Math.abs(dx) < 72 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
    const index = SWIPE_ORDER.indexOf(pathname);
    const next = SWIPE_ORDER[index + (dx < 0 ? 1 : -1)];
    if (!next) return;
    suppressClickUntil.current = Date.now() + 350;
    router.push(next);
  };

  const onClickCapture = (e: React.MouseEvent) => {
    if (Date.now() < suppressClickUntil.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  const mobileNav = nav;
  const openReports = reports.filter((r) => r.status === "open").length;
  const adminBadge = openReports + pendingApprovals;

  useEffect(() => {
    // Long press di UI aplikasi tidak boleh memunculkan menu browser
    // (copy link / simpan gambar / seleksi teks). Kolom isian dikecualikan
    // supaya menu tempel dan seleksi teks tetap normal. Klik biasa dan
    // navigasi keyboard tidak terpengaruh.
    const isEditable = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      Boolean(target.closest("input, textarea, select, [contenteditable='true']"));
    const protect = (e: Event) => {
      if (!isEditable(e.target)) e.preventDefault();
    };
    const markDraggable = () => document.querySelectorAll("img, a").forEach((el) => {
      (el as HTMLElement & { draggable: boolean }).draggable = false;
    });
    markDraggable();
    const observer = new MutationObserver(markDraggable);
    observer.observe(document.body, { childList: true, subtree: true });

    // Lepas setelah long press jangan ikut mengklik (mis. navigasi menu
    // atau tap story berikutnya setelah hold-pause).
    let pressStart: { t: number; x: number; y: number } | null = null;
    let suppressClickUntil = 0;
    const onPointerDown = (e: PointerEvent) => {
      pressStart = isEditable(e.target) ? null : { t: Date.now(), x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!pressStart) return;
      const held = Date.now() - pressStart.t;
      const moved = Math.hypot(e.clientX - pressStart.x, e.clientY - pressStart.y);
      pressStart = null;
      if (held > 550 && moved < 14) suppressClickUntil = Date.now() + 400;
    };
    const onClick = (e: MouseEvent) => {
      if (Date.now() < suppressClickUntil && !isEditable(e.target)) {
        suppressClickUntil = 0;
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("contextmenu", protect, true);
    document.addEventListener("dragstart", protect, true);
    document.addEventListener("selectstart", protect, true);
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("pointerup", onPointerUp, true);
    document.addEventListener("pointercancel", onPointerUp, true);
    document.addEventListener("click", onClick, true);
    return () => {
      observer.disconnect();
      document.removeEventListener("contextmenu", protect, true);
      document.removeEventListener("dragstart", protect, true);
      document.removeEventListener("selectstart", protect, true);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("pointerup", onPointerUp, true);
      document.removeEventListener("pointercancel", onPointerUp, true);
      document.removeEventListener("click", onClick, true);
    };
  }, []);
  const sidebarNav = isAdmin ? [...nav, { href: "/admin", label: "Admin", icon: ShieldCheck }] : nav;

  return (
    <ConfirmProvider>
    <ReportProvider>
    <div className="app">
      <a className="skip-link" href="#main">Lewati ke konten utama</a>
      <aside className="sidebar">
        <Link href="/" className="brand" aria-label="Blok M Connect, ke halaman utama">
<LogoWordmark size="md" />
        </Link>
        {isDemoMode ? <span className="demo-badge">Demo</span> : null}
        <nav aria-label="Navigasi utama">
          {sidebarNav.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link key={item.href} href={isGuest && item.href === "/create" ? "/login" : item.href} className={active ? "nav-link active" : "nav-link"} aria-current={active ? "page" : undefined}>
                {item.href === "/admin" ? (
                  <ShieldCheck size={23} weight={active ? "fill" : "regular"} aria-hidden="true" />
                ) : (
                  <NavIcon href={item.href} active={active} size={23} />
                )}
                <span>{item.label}</span>
                {item.href === "/admin" && adminBadge > 0 ? <span className="badge-count">{adminBadge}</span> : null}
              </Link>
            );
          })}
        </nav>
        <Link href="/login" className="btn btn-outline sidebar-login">
          <SignIn size={20} aria-hidden="true" />
          {userEmail ? "Akun kamu" : "Login"}
        </Link>
      </aside>

      <div className="content-wrap">
        {pathname === "/" ? (
        <header className="mobile-head">
          {isDemoMode ? <span className="demo-badge mobile-demo-badge">Demo</span> : null}
          <Link href="/" className="brand brand-small mobile-brand" aria-label="Blok M Connect, ke halaman utama">
<LogoWordmark size="sm" />
          </Link>
          <div className="mobile-head-actions">
            {isAdmin ? (
              <Link href="/admin" className="icon-btn" aria-label={`Panel admin, ${openReports} laporan terbuka, ${pendingApprovals} pengajuan menunggu persetujuan`}>
                <ShieldCheck size={24} weight={isActive(pathname, "/admin") ? "fill" : "regular"} aria-hidden="true" />
                {adminBadge > 0 ? <span className="badge-count badge-float">{adminBadge}</span> : null}
              </Link>
            ) : null}
            <Link href={isGuest ? "/login" : "/notifications"} className="icon-btn" aria-label={`Notifikasi, ${unreadCount} belum dibaca`}>
              <Bell size={24} weight={isActive(pathname, "/notifications") ? "fill" : "regular"} aria-hidden="true" />
              {unreadCount > 0 ? <span className="badge-count badge-float">{unreadCount}</span> : null}
            </Link>
          </div>
        </header>
        ) : null}
        <main
          id="main" className="main"
          onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onClickCapture={onClickCapture}
        >
          <motion.div
            key={pathname}
            initial={{ opacity: 0, x: pageDir.current * 28 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </main>
        <footer className="footer">
          <p>Blok M Connect</p>
        </footer>
      </div>

      <nav className="bottom-nav" aria-label="Navigasi utama versi HP">
        {mobileNav.map((item) => {
          const active = isActive(pathname, item.href);
          if (item.href === "/create") {
            return (
              <Link key={item.href} href={isGuest ? "/login" : item.href} className={active ? "bottom-create active" : "bottom-create"} aria-label="Buat postingan" aria-current={active ? "page" : undefined}>
                <motion.span whileTap={{ scale: 0.88 }} className="bottom-create-inner">
                  <Plus size={28} weight="bold" aria-hidden="true" />
                </motion.span>
                <span className="bottom-label">Posting</span>
              </Link>
            );
          }
          return (
            <Link key={item.href} href={item.href} className={active ? "bottom-link active" : "bottom-link"} aria-label={item.label} aria-current={active ? "page" : undefined}>
              <NavIcon href={item.href} active={active} size={27} />
              <span className="bottom-label">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <AnimatePresence>
        {toast ? (
          <motion.div
            className="toast" role="status"
            initial={{ opacity: 0, scale: 0.86, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -6 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
          >
            <span className="toast-mark" aria-hidden="true"><LogoMark size={30} /></span>
            <span className="toast-text">{toast}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
    </ReportProvider>
    </ConfirmProvider>
  );
}
