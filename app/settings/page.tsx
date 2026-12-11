"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft, BookmarkSimple, CaretRight, PencilSimple, ShieldCheck, SignIn, SignOut, Sparkle, Trash,
} from "@phosphor-icons/react";
import { ThemeSetting } from "@/components/theme-toggle";
import { useConfirm } from "@/components/confirm-dialog";
import { useStore } from "@/lib/store";

export default function SettingsPage() {
  const router = useRouter();
  const { deleteAvatar, isAdmin, isDemoMode, onboarded, profile, signOut, userEmail } = useStore();
  const confirm = useConfirm();

  const removeAvatar = () => {
    if (!profile.avatarUrl) return;
    confirm({
      title: "Hapus foto profil ini?",
      description: "Foto profil akan dihapus dan diganti inisial namamu.",
      confirmLabel: "Hapus",
      loadingLabel: "Menghapus...",
      icon: "trash",
      onConfirm: deleteAvatar,
    });
  };

  const logout = () => {
    confirm({
      title: "Keluar dari akun?",
      description: "Kamu perlu masuk lagi untuk memakai akun ini.",
      confirmLabel: "Keluar",
      loadingLabel: "Mengeluarkan...",
      icon: "logout",
      onConfirm: async () => {
        await signOut();
        router.push("/login");
      },
    });
  };

  return (
    <motion.div
      className="settings-wrap"
      initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22 }}
    >
      <header className="settings-topbar">
        <Link href="/profile" className="icon-btn back-icon" aria-label="Kembali ke profil">
          <ArrowLeft size={24} aria-hidden="true" />
        </Link>
        <h1>Pengaturan</h1>
      </header>

      <p className="settings-section">Akun</p>
      <nav className="settings-list" aria-label="Pengaturan akun">
        <Link href="/profile/edit" className="settings-row">
          <PencilSimple size={23} aria-hidden="true" />
          <span>Edit profil</span>
          <span className="spacer" />
          <CaretRight size={18} className="settings-chevron" aria-hidden="true" />
        </Link>
        <button
          type="button"
          className="settings-row"
          onClick={removeAvatar}
          disabled={!profile.avatarUrl}
          aria-disabled={!profile.avatarUrl}
        >
          <Trash size={23} aria-hidden="true" />
          <span>Hapus foto profil</span>
          <span className="spacer" />
          {!profile.avatarUrl ? <small>Belum ada foto</small> : null}
        </button>
        <Link href="/profile?tab=saved" className="settings-row">
          <BookmarkSimple size={23} aria-hidden="true" />
          <span>Saved</span>
          <span className="spacer" />
          <CaretRight size={18} className="settings-chevron" aria-hidden="true" />
        </Link>
        {!onboarded ? (
          <Link href="/onboarding" className="settings-row">
            <Sparkle size={23} aria-hidden="true" />
            <span>Isi minatmu</span>
            <span className="spacer" />
            <CaretRight size={18} className="settings-chevron" aria-hidden="true" />
          </Link>
        ) : null}
        {isAdmin ? (
          <Link href="/admin" className="settings-row">
            <ShieldCheck size={23} aria-hidden="true" />
            <span>Admin</span>
            <span className="spacer" />
            <CaretRight size={18} className="settings-chevron" aria-hidden="true" />
          </Link>
        ) : null}
      </nav>

      <p className="settings-section">Tampilan</p>
      <ThemeSetting />

      <p className="settings-section">Sesi</p>
      <div className="settings-list">
        {userEmail ? (
          <button type="button" className="settings-row" onClick={logout}>
            <SignOut size={23} aria-hidden="true" />
            <span>Keluar</span>
            <span className="spacer" />
            <small>{userEmail}</small>
          </button>
        ) : (
          <Link href="/login" className="settings-row">
            <SignIn size={23} aria-hidden="true" />
            <span>Masuk</span>
            <span className="spacer" />
            <CaretRight size={18} className="settings-chevron" aria-hidden="true" />
          </Link>
        )}
      </div>

      {isDemoMode ? <p className="settings-note">Mode demo dengan data contoh.</p> : null}
    </motion.div>
  );
}
