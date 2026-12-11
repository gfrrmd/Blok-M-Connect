"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { EnvelopeSimple, GoogleLogo, SignOut, UserCircle } from "@phosphor-icons/react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { LogoMark, PageShell } from "@/components/ui";

export default function LoginPage() {
  const { userEmail, signOut } = useStore();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const redirectTo = () => `${window.location.origin}/auth/callback`;

  const magicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabase();
    if (!supabase) {
      setError("Supabase belum disambungkan. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY dulu, atau lanjut mode demo.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Emailnya kelihatan belum lengkap. Cek lagi ya.");
      return;
    }
    setBusy(true);
    setError(null);
    setOk(null);
    const { error: authError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo() },
    });
    setBusy(false);
    if (authError) setError("Magic link gagal dikirim. Cek pengaturan Auth dan redirect URL di Supabase.");
    else setOk("Magic link terkirim. Buka email kamu dan klik linknya untuk masuk.");
  };

  const google = async () => {
    const supabase = getSupabase();
    if (!supabase) {
      setError("Supabase belum disambungkan. Isi env Supabase dulu, atau lanjut mode demo.");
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
      setError("Login Google belum aktif. Aktifkan provider Google di Supabase Auth.");
    }
  };

  return (
    <div className="login-wrap">
      <PageShell title="Masuk ke Blok M Connect" intro="Satu akun buat posting, follow orang, RSVP event, dan simpan spot favorit.">
        <motion.section className="panel" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <div style={{ display: "grid", justifyItems: "center", marginBottom: 18 }}>
            <LogoMark size={58} />
            <p className="muted" style={{ margin: "8px 0 0", textAlign: "center" }}>People, places, and moments in Blok M.</p>
          </div>

          {userEmail ? (
            <div style={{ display: "grid", gap: 12 }}>
              <p className="form-ok">Kamu login sebagai {userEmail}.</p>
              <Link href="/profile" className="btn btn-primary full"><UserCircle size={20} aria-hidden="true" /> Buka profilku</Link>
              <button type="button" className="btn btn-outline full" onClick={() => void signOut()}>
                <SignOut size={20} aria-hidden="true" /> Logout
              </button>
            </div>
          ) : (
            <>
              {!isSupabaseConfigured ? (
                <p className="banner" role="note" style={{ marginBottom: 16 }}>
                  Mode demo aktif karena env Supabase belum diisi. Kamu tetap bisa coba feed, like, komentar, RSVP, dan posting lokal tanpa login.
                </p>
              ) : null}
              <button type="button" className="btn btn-outline full" onClick={google} disabled={busy}>
                <GoogleLogo size={21} weight="bold" aria-hidden="true" /> Lanjut dengan Google
              </button>
              <div className="divider">atau pakai email</div>
              <form onSubmit={magicLink} noValidate>
                <div className="field">
                  <label htmlFor="email">Email</label>
                  <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" required />
                </div>
                {error ? <p className="form-error" role="alert">{error}</p> : null}
                {ok ? <p className="form-ok" role="status">{ok}</p> : null}
                <button type="submit" className="btn btn-primary full" disabled={busy}>
                  <EnvelopeSimple size={20} weight="duotone" aria-hidden="true" />
                  {busy ? "Mengirim..." : "Kirim magic link"}
                </button>
              </form>
              <p className="muted" style={{ textAlign: "center", marginBottom: 0 }}>
                Cuma mau lihat-lihat? <Link href="/" style={{ fontWeight: 850, color: "var(--orange-deep)" }}>Masuk mode demo</Link>
              </p>
            </>
          )}
        </motion.section>
      </PageShell>
    </div>
  );
}
