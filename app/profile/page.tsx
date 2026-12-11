"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ProfileView } from "@/components/profile-view";
import { FeedSkeleton } from "@/components/ui";
import { useStore } from "@/lib/store";

function ProfileInner() {
  const params = useSearchParams();
  const { ready, profile } = useStore();
  if (!ready) return <FeedSkeleton />;
  return (
    <ProfileView
      person={profile}
      isSelf
      initialTab={params.get("tab") === "saved" ? "saved" : "posts"}
      initialEditing={params.get("edit") === "1"}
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
