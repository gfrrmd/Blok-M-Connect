"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "@phosphor-icons/react";
import { optimizedMediaUrl } from "@/lib/cloudinary";
import { useStore } from "@/lib/store";
import { Avatar, VerifiedBadge } from "./ui";
import { StoryViewer, useStoryGroups } from "./story-viewer";

export function StoryStrip() {
  const { profile, profiles, isGuest } = useStore();
  const groups = useStoryGroups();
  const [viewerUsername, setViewerUsername] = useState<string | null>(null);
  const ownGroup = groups.find((g) => g.username === profile.username);
  const otherGroups = groups.filter((g) => g.username !== profile.username);

  return (
    <section className="story-strip" aria-label="Story 24 jam komunitas">
      <div className="story-row">
        <div className="story-item story-own">
          {ownGroup ? (
            <button
              type="button" className="story-own-main"
              onClick={() => setViewerUsername(ownGroup.username)}
              aria-label="Lihat story kamu"
            >
              <span className="story-ring">
                {ownGroup.stories[0].mediaType === "video" ? (
                  <span className="story-thumb-video"><Avatar name={profile.displayName} size={54} src={profile.avatarUrl ? optimizedMediaUrl(profile.avatarUrl, 200) : undefined} /></span>
                ) : (
                  <Image src={optimizedMediaUrl(ownGroup.stories[0].mediaUrl, 200)} alt="" width={160} height={160} />
                )}
              </span>
              <span className="story-label">Story kamu</span>
            </button>
          ) : (
            <Link href={isGuest ? "/login" : "/story/create"} className="story-own-main" aria-label={isGuest ? "Login untuk membuat story" : "Buat story kamu"}>
              <span className="story-add-ring">
                <Avatar name={isGuest ? "Tamu" : profile.displayName} size={64} src={!isGuest && profile.avatarUrl ? optimizedMediaUrl(profile.avatarUrl, 200) : undefined} />
              </span>
              <span className="story-label">Story kamu</span>
            </Link>
          )}
          <Link href={isGuest ? "/login" : "/story/create"} className="story-plus" aria-label={isGuest ? "Login untuk membuat story" : "Tambah story"}>
            <Plus size={16} weight="bold" aria-hidden="true" />
          </Link>
        </div>
        {otherGroups.map((group) => (
          <button
            key={group.username} type="button" className="story-item"
            onClick={() => setViewerUsername(group.username)}
            aria-label={`Lihat story ${group.displayName}${group.allViewed ? ", sudah dilihat" : ""}`}
          >
            <span className={group.allViewed ? "story-ring viewed" : "story-ring"}>
              {group.stories[0].mediaType === "video" ? (
                <span className="story-thumb-video"><Avatar name={group.displayName} size={54} src={profiles.find((person) => person.username === group.username)?.avatarUrl ? optimizedMediaUrl(profiles.find((person) => person.username === group.username)!.avatarUrl!, 200) : undefined} /></span>
              ) : (
                <Image src={optimizedMediaUrl(group.stories[0].mediaUrl, 200)} alt="" width={160} height={160} />
              )}
            </span>
            <span className="story-label"><span className="story-label-text">@{group.username}</span>{(group.stories[0].authorRole === "admin" || group.stories[0].authorVerified || profiles.find((person) => person.username === group.username)?.role === "admin" || profiles.find((person) => person.username === group.username)?.verified) ? <VerifiedBadge size={12} /> : null}</span>
          </button>
        ))}
        {!groups.length ? <p className="muted" style={{ margin: "auto 0" }}>Belum ada story aktif. Jadi yang pertama hari ini.</p> : null}
      </div>
      {viewerUsername ? (
        <StoryViewer initialUsername={viewerUsername} onClose={() => setViewerUsername(null)} />
      ) : null}
    </section>
  );
}
