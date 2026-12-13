"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { SignOut, UserCircle } from "@phosphor-icons/react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { LogoWordmark, PageShell } from "@/components/ui";
import { useConfirm } from "@/components/confirm-dialog";

function GoogleG() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.193 5.236C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  );
}

export default function LoginPage() {
  const { userEmail, signOut } = useStore();
  const confirm = useConfirm();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const redirectTo = () => `${window.location.origin}/auth/callback`;


  const google = async () => {
    const supabase = getSupabase();
    if (!supabase) {
      setError("Login belum tersedia saat ini. Kamu bisa lanjut memakai mode demo.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectTo() },
    });
    if (authError) {
      setBusy(false);
      setError("Login Google belum tersedia. Coba lagi nanti.");
    }
  };

  return (
    <div className="login-wrap">
      <PageShell title="Masuk">
        <motion.section className="panel" initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }}>
          <div style={{ display: "grid", justifyItems: "center", marginBottom: 18 }}>
            <LogoWordmark size="lg" />
            <p className="muted" style={{ margin: "8px 0 0", textAlign: "center" }}></p>
          </div>

          {userEmail ? (
            <div style={{ display: "grid", gap: 12 }}>
              <p className="form-ok">Kamu login sebagai {userEmail}.</p>
              <Link href="/profile" className="btn btn-primary full"><UserCircle size={20} aria-hidden="true" /> Buka profilku</Link>
              <button type="button" className="btn btn-outline full" onClick={() => confirm({ title: "Keluar dari akun?", description: "Kamu perlu masuk lagi untuk memakai akun ini.", confirmLabel: "Keluar", loadingLabel: "Mengeluarkan...", icon: "logout", onConfirm: signOut })}>
                <SignOut size={20} aria-hidden="true" /> Keluar
              </button>
            </div>
          ) : (
            <>
              {!isSupabaseConfigured ? (
                <p className="banner" role="note" style={{ marginBottom: 16 }}>
                  Mode demo. Bisa coba tanpa login.
                </p>
              ) : null}
              <button type="button" className="btn btn-outline full" onClick={google} disabled={busy}>
                <GoogleG /> Lanjut dengan Google
              </button>
              {error ? <p className="form-error" role="alert" style={{ marginTop: 12 }}>{error}</p> : null}
              <p className="muted" style={{ textAlign: "center", marginBottom: 0 }}>
                Cuma mau lihat-lihat? <Link href="/" style={{ fontWeight: 850, color: "var(--accent-strong)" }}>{isSupabaseConfigured ? "Kembali ke beranda" : "Masuk mode demo"}</Link>
              </p>
              <p className="muted" style={{ textAlign: "center", marginBottom: 0, fontSize: 13 }}>
                Dengan lanjut, kamu setuju dengan <Link href="/terms" style={{ fontWeight: 750, color: "var(--accent-strong)" }}>Syarat Layanan</Link> dan <Link href="/privacy" style={{ fontWeight: 750, color: "var(--accent-strong)" }}>Kebijakan Privasi</Link> kami.
              </p>
            </>
          )}
        </motion.section>
      </PageShell>
    </div>
  );
}
