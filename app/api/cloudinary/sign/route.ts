import { NextResponse } from "next/server";
import { cloudinaryServerConfig, isCloudinaryServerConfigured, signCloudinaryParams, verifyRequestUser } from "@/lib/cloudinary-server";

const allowedFolders = new Set(["blok-m-connect/posts", "blok-m-connect/stories", "blok-m-connect/avatars"]);

export async function POST(request: Request) {
  if (!isCloudinaryServerConfigured()) {
    return NextResponse.json(
      { error: "Cloudinary belum disambungkan di server. Isi env Cloudinary di Vercel, lalu redeploy." },
      { status: 503 },
    );
  }
  const verified = await verifyRequestUser(request);
  if (!verified) {
    return NextResponse.json({ error: "Login dulu untuk upload media." }, { status: 401 });
  }
  // User suspended tidak boleh upload media baru.
  const { data: profile } = await verified.client
    .from("profiles")
    .select("status")
    .eq("id", verified.userId)
    .maybeSingle();
  if (profile?.status === "suspended") {
    return NextResponse.json({ error: "Akun kamu sedang dibatasi admin, jadi belum bisa upload media." }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { folder?: string };
  const folder = body.folder ?? "";
  if (!allowedFolders.has(folder)) {
    return NextResponse.json({ error: "Folder upload tidak dikenal." }, { status: 400 });
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams({ folder, timestamp });
  const { apiKey } = cloudinaryServerConfig();
  return NextResponse.json({ signature, timestamp, apiKey, folder });
}
