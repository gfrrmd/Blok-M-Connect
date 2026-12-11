import { NextResponse } from "next/server";
import { destroyCloudinaryAsset, isCloudinaryServerConfigured, verifyRequestUser } from "@/lib/cloudinary-server";

/**
 * Hapus aset Cloudinary hanya bila peminta adalah pemilik aset atau admin.
 * Kepemilikan dicek dari database: posts, stories, atau avatar profil.
 */
export async function POST(request: Request) {
  if (!isCloudinaryServerConfigured()) {
    return NextResponse.json({ ok: true, skipped: true });
  }
  const verified = await verifyRequestUser(request);
  if (!verified) return NextResponse.json({ error: "Login dulu." }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { publicId?: string; resourceType?: string };
  const publicId = body.publicId ?? "";
  if (!publicId.startsWith("blok-m-connect/")) {
    return NextResponse.json({ error: "Aset tidak dikenal." }, { status: 400 });
  }
  const resourceType = body.resourceType === "video" ? "video" : "image";
  const { client, userId } = verified;

  const { data: me } = await client.from("profiles").select("role").eq("id", userId).maybeSingle();
  const isAdmin = me?.role === "admin";

  let isOwner = false;
  if (!isAdmin) {
    const [post, story, profile] = await Promise.all([
      client.from("posts").select("author_id").eq("cloudinary_public_id", publicId).maybeSingle(),
      client.from("stories").select("user_id").eq("cloudinary_public_id", publicId).maybeSingle(),
      client.from("profiles").select("id").eq("avatar_public_id", publicId).maybeSingle(),
    ]);
    isOwner =
      post.data?.author_id === userId ||
      story.data?.user_id === userId ||
      profile.data?.id === userId;
  }
  if (!isAdmin && !isOwner) {
    return NextResponse.json({ error: "Kamu tidak berhak menghapus aset ini." }, { status: 403 });
  }
  const ok = await destroyCloudinaryAsset(publicId, resourceType);
  return NextResponse.json({ ok });
}
