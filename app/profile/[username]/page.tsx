"use client";

import { use } from "react";
import { ProfileView } from "@/components/profile-view";
import { EmptyState, FeedSkeleton } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function PublicProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  const { ready, profiles, profile } = useStore();
  if (!ready) return <FeedSkeleton />;
  const person = profiles.find((p) => p.username === username) ?? (profile.username === username ? profile : undefined);
  if (!person) {
    return <EmptyState title="Profil tidak ditemukan" text={`@${username} belum ada di Blok M Connect.`} href="/explore" action="Balik ke Explore" />;
  }
  return <ProfileView person={person} isSelf={person.username === profile.username} />;
}
