"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft } from "@phosphor-icons/react";
import { PostCard } from "@/components/post-card";
import { DemoBanner, EmptyState, FeedSkeleton } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { ready, posts } = useStore();
  const post = posts.find((item) => item.id === id);

  const goBack = () => {
    const historyIndex = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof historyIndex === "number" ? historyIndex > 0 : window.history.length > 1) {
      router.back();
    } else {
      router.push("/explore");
    }
  };

  if (!ready) return <FeedSkeleton />;

  return (
    <motion.div
      className="page-shell"
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.32 }}
    >
      <button
        type="button"
        className="btn btn-outline btn-small"
        style={{ marginBottom: 16 }}
        onClick={goBack}
      >
        <ArrowLeft size={18} aria-hidden="true" /> Kembali
      </button>

      <DemoBanner />

      {post ? (
        <div className="feed-column">
          <PostCard post={post} onDeleted={() => router.push("/profile")} />
        </div>
      ) : (
        <EmptyState
          title="Postingan tidak ditemukan"
          text="Postingan ini mungkin sudah dihapus atau linknya tidak lengkap."
          href="/explore"
          action="Lihat Explore"
        />
      )}
    </motion.div>
  );
}
