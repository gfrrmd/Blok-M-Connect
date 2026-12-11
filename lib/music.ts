export interface MusicTrack {
  trackId: number;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
  previewUrl: string;
  durationMs: number;
  explicit: boolean;
}

const PREVIEW_HOSTS = new Set(["audio-ssl.itunes.apple.com"]);
const ARTWORK_HOSTS = new Set([
  "is1-ssl.mzstatic.com",
  "is2-ssl.mzstatic.com",
  "is3-ssl.mzstatic.com",
  "is4-ssl.mzstatic.com",
  "is5-ssl.mzstatic.com",
]);

function isHttpsUrl(value: unknown, hosts: Set<string>): value is string {
  if (typeof value !== "string" || value.length > 1000) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && hosts.has(url.hostname);
  } catch {
    return false;
  }
}

function cleanText(value: unknown, max = 200): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Validasi metadata musik dari klien/API sebelum disimpan atau diputar. */
export function sanitizeMusicTrack(input: unknown): MusicTrack | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const trackId = Number(raw.trackId);
  const title = cleanText(raw.title);
  const artist = cleanText(raw.artist);
  const album = cleanText(raw.album);
  const durationMs = Number(raw.durationMs);
  if (!Number.isSafeInteger(trackId) || trackId <= 0) return null;
  if (!title || !artist) return null;
  if (!isHttpsUrl(raw.previewUrl, PREVIEW_HOSTS)) return null;
  if (!isHttpsUrl(raw.artworkUrl, ARTWORK_HOSTS)) return null;
  return {
    trackId,
    title,
    artist,
    album,
    artworkUrl: raw.artworkUrl,
    previewUrl: raw.previewUrl,
    durationMs: Number.isFinite(durationMs) && durationMs > 0 ? Math.min(Math.round(durationMs), 3_600_000) : 0,
    explicit: raw.explicit === true,
  };
}

export function musicFromRow(row: Record<string, unknown>): MusicTrack | null {
  if (row.music_track_id == null) return null;
  return sanitizeMusicTrack({
    trackId: row.music_track_id,
    title: row.music_title,
    artist: row.music_artist,
    album: row.music_album,
    artworkUrl: row.music_artwork_url,
    previewUrl: row.music_preview_url,
    durationMs: row.music_duration_ms,
    explicit: row.music_explicit,
  });
}

export function musicToRow(music: MusicTrack | null | undefined) {
  const track = music ? sanitizeMusicTrack(music) : null;
  return {
    music_track_id: track?.trackId ?? null,
    music_title: track?.title ?? null,
    music_artist: track?.artist ?? null,
    music_album: track?.album ?? null,
    music_artwork_url: track?.artworkUrl ?? null,
    music_preview_url: track?.previewUrl ?? null,
    music_duration_ms: track?.durationMs ?? null,
    music_explicit: track?.explicit ?? false,
  };
}

export function formatDuration(durationMs: number): string {
  if (!durationMs) return "";
  const totalSeconds = Math.round(durationMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
