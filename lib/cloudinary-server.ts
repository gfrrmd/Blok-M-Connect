import { createHash } from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Helper server-only untuk Cloudinary dan verifikasi sesi Supabase.
 * API secret hanya dibaca di sini dan tidak pernah dikirim ke browser.
 */

export const cloudinaryServerConfig = () => ({
  cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  apiSecret: process.env.CLOUDINARY_API_SECRET,
});

export const isCloudinaryServerConfigured = () => {
  const c = cloudinaryServerConfig();
  return Boolean(c.cloudName && c.apiKey && c.apiSecret);
};

export function signCloudinaryParams(params: Record<string, string | number>): string {
  const { apiSecret } = cloudinaryServerConfig();
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(`${toSign}${apiSecret}`).digest("hex");
}

export async function destroyCloudinaryAsset(publicId: string, resourceType: "image" | "video" = "image"): Promise<boolean> {
  if (!isCloudinaryServerConfigured()) return false;
  const { cloudName, apiKey } = cloudinaryServerConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams({ public_id: publicId, timestamp });
  const form = new FormData();
  form.append("public_id", publicId);
  form.append("api_key", apiKey as string);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`, {
    method: "POST",
    body: form,
  });
  return res.ok;
}

export function supabaseAnonClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, { auth: { persistSession: false } });
}

/** Verifikasi access token Supabase dari header Authorization. Mengembalikan user id atau null. */
export async function verifyRequestUser(request: Request): Promise<{ userId: string; client: SupabaseClient } | null> {
  const client = supabaseAnonClient();
  if (!client) return null;
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return null;
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  // Klien dengan token user supaya query berikutnya tetap tunduk RLS sebagai user itu.
  const userClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
    { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${token}` } } },
  );
  return { userId: data.user.id, client: userClient };
}
