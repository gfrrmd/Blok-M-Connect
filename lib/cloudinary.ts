"use client";

import { getSupabase } from "./supabase";

export const cloudinaryCloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
export const isCloudinaryConfigured = Boolean(cloudinaryCloudName);

export type MediaFolder = "posts" | "stories" | "avatars";

/** Tambahkan transformasi hemat bandwidth untuk URL Cloudinary, biarkan URL lain apa adanya. */
export function optimizedMediaUrl(url: string, width = 900): string {
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  if (/\/upload\/[^/]*f_auto/.test(url)) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width},c_limit/`);
}

export function validateMediaFile(file: File, kind: "image" | "any"): string | null {
  const isImage = file.type.startsWith("image/");
  const isVideo = file.type.startsWith("video/");
  if (kind === "image" && !isImage) return "File harus berupa foto, misalnya JPG, PNG, atau WebP.";
  if (!isImage && !isVideo) return "File harus berupa foto atau video umum, misalnya JPG, PNG, MP4, atau WebM.";
  if (isImage && file.size > 10 * 1024 * 1024) return "Foto maksimal 10 MB. Kecilkan dulu fotonya, lalu coba lagi.";
  if (isVideo && file.size > 50 * 1024 * 1024) return "Video maksimal 50 MB. Potong durasinya jadi pendek, lalu coba lagi.";
  return null;
}

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  resourceType: "image" | "video";
}

/**
 * Upload langsung dari browser ke Cloudinary memakai signature dari server kita.
 * File tidak melewati Vercel, jadi tidak kena batas ukuran body serverless.
 */
export async function uploadToCloudinary(file: File, folder: MediaFolder): Promise<CloudinaryUploadResult> {
  if (!cloudinaryCloudName) throw new Error("Cloudinary belum disambungkan. Isi env Cloudinary di Vercel dulu.");
  const supabase = getSupabase();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  if (!session) throw new Error("Login dulu untuk upload media ke Cloudinary.");

  const signRes = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ folder: `blok-m-connect/${folder}` }),
  });
  if (!signRes.ok) {
    const body = (await signRes.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? "Server belum bisa memberi izin upload. Cek env Cloudinary di Vercel.");
  }
  const signed = (await signRes.json()) as { signature: string; timestamp: number; apiKey: string; folder: string };

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signed.apiKey);
  form.append("timestamp", String(signed.timestamp));
  form.append("folder", signed.folder);
  form.append("signature", signed.signature);

  const resourceType = file.type.startsWith("video/") ? "video" : "image";
  const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudinaryCloudName}/${resourceType}/upload`, {
    method: "POST",
    body: form,
  });
  if (!uploadRes.ok) throw new Error("Upload ke Cloudinary gagal. Cek koneksi dan ukuran file, lalu coba lagi.");
  const data = (await uploadRes.json()) as { secure_url: string; public_id: string };
  return { url: data.secure_url, publicId: data.public_id, resourceType };
}

/** Minta server menghapus aset Cloudinary. Aman dipanggil walau Cloudinary belum terkonfigurasi. */
export async function deleteCloudinaryAsset(publicId?: string, resourceType: "image" | "video" = "image"): Promise<void> {
  if (!publicId || !cloudinaryCloudName) return;
  const supabase = getSupabase();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  if (!session) return;
  try {
    await fetch("/api/cloudinary/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ publicId, resourceType }),
    });
  } catch {
    // Penghapusan aset bersifat best effort, konten sudah disembunyikan atau dihapus dari database.
  }
}
