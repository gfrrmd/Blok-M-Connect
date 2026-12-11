"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle, WarningCircle } from "@phosphor-icons/react";
import { getSupabase } from "@/lib/supabase";
import { PageShell } from "@/components/ui";

function CallbackInner() {
  const params = useSearchParams();
  const router = useRouter();
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("Sedang menyelesaikan login...");

  useEffect(() => {
    const finish = async () => {
      const supabase = getSupabase();
      const code = params.get("code");
      if (!supabase) {
        setState("error");
        setMessage("Supabase belum disambungkan, jadi login belum bisa diselesaikan.");
        return;
      }
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setState("error");
          setMessage("Link login sudah kedaluwarsa atau sudah dipakai. Minta magic link baru dari halaman login.");
          return;
        }
      }
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setState("ok");
        setMessage("Login berhasil. Mengantar kamu ke profil...");
        setTimeout(() => router.push("/profile"), 900);
      } else {
        setState("error");
        setMessage("Sesi login tidak ditemukan. Coba masuk lagi dari halaman login.");
      }
    };
    void finish();
  }, [params, router]);

  return (
    <PageShell title="Menyelesaikan login">
      <section className="panel" style={{ textAlign: "center", display: "grid", justifyItems: "center", gap: 10 }}>
        {state === "ok" ? <CheckCircle size={52} weight="duotone" color="#B93E02" aria-hidden="true" /> : null}
        {state === "error" ? <WarningCircle size={52} weight="duotone" color="#B93E02" aria-hidden="true" /> : null}
        <p role={state === "error" ? "alert" : "status"} style={{ margin: 0 }}>{message}</p>
        {state === "error" ? <Link href="/login" className="btn btn-primary">Balik ke login</Link> : null}
      </section>
    </PageShell>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<p className="muted">Memuat callback login...</p>}>
      <CallbackInner />
    </Suspense>
  );
}
