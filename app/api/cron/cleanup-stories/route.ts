import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { destroyCloudinaryAsset } from "@/lib/cloudinary-server";

/**
 * Bersihkan story kedaluwarsa: hapus file Cloudinary lalu baris databasenya.
 * Dipanggil cron Vercel harian. Story sudah hilang dari tampilan tepat setelah
 * 24 jam karena query selalu menyaring expires_at, cron ini hanya membereskan
 * file fisiknya. Butuh CRON_SECRET dan SUPABASE_SERVICE_ROLE_KEY (server-only).
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") ?? "";
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY belum diisi di Vercel, pembersihan file dilewati. Story tetap hilang dari tampilan setelah 24 jam." },
      { status: 503 },
    );
  }
  const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data: expired, error } = await supabase
    .from("stories")
    .select("id, cloudinary_public_id, media_type")
    .lt("expires_at", new Date().toISOString())
    .limit(200);
  if (error) return NextResponse.json({ error: "Gagal membaca story kedaluwarsa." }, { status: 500 });
  if (!expired?.length) return NextResponse.json({ ok: true, deleted: 0 });

  let assetsDeleted = 0;
  for (const story of expired) {
    if (story.cloudinary_public_id) {
      const ok = await destroyCloudinaryAsset(
        story.cloudinary_public_id,
        story.media_type === "video" ? "video" : "image",
      );
      if (ok) assetsDeleted += 1;
    }
  }
  const { error: deleteError } = await supabase
    .from("stories")
    .delete()
    .in("id", expired.map((s) => s.id));
  if (deleteError) return NextResponse.json({ error: "File dibersihkan, baris database gagal dihapus." }, { status: 500 });
  return NextResponse.json({ ok: true, deleted: expired.length, assetsDeleted });
}
