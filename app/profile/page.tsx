"use client";

import { ProfileView } from "@/components/profile-view";
import { FeedSkeleton } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function ProfilePage() {
  const { ready, profile } = useStore();
  if (!ready) return <FeedSkeleton />;
  return <ProfileView person={profile} isSelf />;
}
