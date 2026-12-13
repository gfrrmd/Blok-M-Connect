"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SignIn } from "@phosphor-icons/react";
import { ProfileView } from "@/components/profile-view";
import { EmptyState, FeedSkeleton, PageShell } from "@/components/ui";
import { useStore } from "@/lib/store";

function ProfileInner() {
  const params = useSearchParams();
  const { ready, authReady, isGuest, profile } = useStore();
  if (!ready || !authReady) return <FeedSkeleton />;
  if (isGuest) {
    return (
      <PageShell title="Akun">
        <EmptyState
          title="Login dulu yuk"
          text="Kamu sedang melihat-lihat sebagai tamu. Login untuk posting, membuat story, dan punya profil sendiri di Blok M Connect."
        />
        <div style={{ display: "grid", justifyItems: "center", marginTop: 16 }}>
          <Link href="/login" className="btn btn-primary">
            <SignIn size={20} aria-hidden="true" /> Lanjut dengan Google
          </Link>
        </div>
      </PageShell>
    );
  }
  return (
    <ProfileView
      person={profile}
      isSelf
      initialTab={params.get("tab") === "saved" ? "saved" : "posts"}
    />
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <ProfileInner />
    </Suspense>
  );
}
