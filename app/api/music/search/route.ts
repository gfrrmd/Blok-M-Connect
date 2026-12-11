import { NextResponse } from "next/server";
import { sanitizeMusicTrack, type MusicTrack } from "@/lib/music";

export const runtime = "nodejs";

interface ItunesResult {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
  trackExplicitness?: string;
  kind?: string;
}

async function searchItunes(term: string): Promise<ItunesResult[]> {
  const params = new URLSearchParams({
    term,
    media: "music",
    entity: "song",
    limit: "25",
    country: "ID",
  });
  const response = await fetch(`https://itunes.apple.com/search?${params.toString()}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
    next: { revalidate: 3600 },
  });
  if (!response.ok) throw new Error(`iTunes ${response.status}`);
  const data = (await response.json()) as { results?: ItunesResult[] };
  return Array.isArray(data.results) ? data.results : [];
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Skor relevansi sederhana: kata yang diawali keyword (parsial) di judul
 * paling tinggi, lalu artis, lalu album. Ini yang membuat "Bir"
 * memunculkan "BIRDS OF A FEATHER" di atas hasil yang cuma mirip bunyi.
 */
function score(track: MusicTrack, query: string): number {
  const tokens = normalize(query).split(" ").filter(Boolean);
  const titleWords = normalize(track.title).split(" ").filter(Boolean);
  const artistWords = normalize(track.artist).split(" ").filter(Boolean);
  const albumWords = normalize(track.album).split(" ").filter(Boolean);
  let total = 0;
  for (const token of tokens) {
    // Keyword pendek biasanya ketikan parsial, jadi kata yang melengkapinya
    // (mis. "Bir" -> "Birds") didahulukan dari judul yang persis sama.
    if (titleWords.some((w) => w.length > token.length && w.startsWith(token))) total += 110;
    else if (titleWords.some((w) => w === token)) total += 90;
    else if (artistWords.some((w) => w.startsWith(token))) total += 55;
    else if (albumWords.some((w) => w.startsWith(token))) total += 30;
    else if (normalize(`${track.title} ${track.artist}`).includes(token)) total += 15;
  }
  if (normalize(track.title).startsWith(normalize(query))) total += 25;
  return total;
}

export async function GET(request: Request) {
  const query = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (query.length < 2) {
    return NextResponse.json({ results: [] }, { headers: { "Cache-Control": "public, max-age=60" } });
  }

  // iTunes Search tidak mendukung pencarian prefix murni, jadi untuk keyword
  // satu kata kita tambahkan varian jamak ("Bir" -> "Birs") yang oleh iTunes
  // dicocokkan secara fuzzy ke "Birds", lalu hasilnya digabung dan diurutkan
  // ulang berdasarkan relevansi prefix.
  const terms = [query];
  if (!query.includes(" ") && query.length >= 3) terms.push(`${query}s`);

  try {
    const batches = await Promise.allSettled(terms.map(searchItunes));
    const byId = new Map<number, { track: MusicTrack; rank: number }>();
    for (const batch of batches) {
      if (batch.status !== "fulfilled") continue;
      batch.value.forEach((item, rank) => {
        if (item.kind && item.kind !== "song") return;
        const track = sanitizeMusicTrack({
          trackId: item.trackId,
          title: item.trackName,
          artist: item.artistName,
          album: item.collectionName ?? "",
          artworkUrl: item.artworkUrl100,
          previewUrl: item.previewUrl,
          durationMs: item.trackTimeMillis,
          explicit: item.trackExplicitness === "explicit",
        });
        if (!track) return;
        const existing = byId.get(track.trackId);
        if (!existing || rank < existing.rank) byId.set(track.trackId, { track, rank });
      });
    }
    if (!byId.size && batches.every((b) => b.status === "rejected")) {
      return NextResponse.json({ error: "Pencarian musik lagi tidak bisa diakses. Coba lagi sebentar." }, { status: 502 });
    }
    const results = [...byId.values()]
      .map(({ track, rank }) => ({ track, relevance: score(track, query) + Math.max(0, 15 - rank) }))
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 20)
      .map(({ track }) => track);
    return NextResponse.json(
      { results },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
    );
  } catch {
    return NextResponse.json({ error: "Pencarian musik lagi tidak bisa diakses. Coba lagi sebentar." }, { status: 502 });
  }
}
