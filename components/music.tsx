"use client";

import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import {
  CaretRight, MagnifyingGlass, MusicNote, Pause, Play, X,
} from "@phosphor-icons/react";
import { formatDuration, type MusicTrack } from "@/lib/music";
import { useStore } from "@/lib/store";

interface Candidate {
  track: MusicTrack;
  ratio: number;
}

interface VideoCandidate {
  element: HTMLVideoElement;
  ratio: number;
  priority: number;
  /** Editor trimmer dikendalikan user: arbiter tidak boleh play/pause sendiri. */
  manual?: boolean;
}

interface MusicContextValue {
  muted: boolean;
  toggleMute: () => void;
  activeKey: string | null;
  registerCandidate: (key: string, track: MusicTrack, ratio: number) => void;
  unregisterCandidate: (key: string) => void;
  registerVideoCandidate: (key: string, element: HTMLVideoElement, ratio: number, priority?: number, manual?: boolean) => void;
  unregisterVideoCandidate: (key: string) => void;
  setStoryTrack: (track: MusicTrack | null) => void;
  setPreview: (track: MusicTrack | null, playing: boolean) => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

/**
 * Arbiter suara global untuk musik dan video.
 * Preview picker paling prioritas. Video dominan autoplay muted; setelah
 * user unmute, suara video aktif mengambil alih dan musik dijeda agar tidak
 * bentrok. Tanpa video bersuara, musik mengikuti story/postingan dominan.
 */
export function MusicProvider({ children }: { children: ReactNode }) {
  const [muted, setMuted] = useState(true);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const candidatesRef = useRef(new Map<string, Candidate>());
  const videoCandidatesRef = useRef(new Map<string, VideoCandidate>());
  const storyTrackRef = useRef<MusicTrack | null>(null);
  const previewRef = useRef<{ track: MusicTrack | null; playing: boolean }>({ track: null, playing: false });
  const mutedRef = useRef(true);
  const currentSrcRef = useRef("");
  const switchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleApplyRef = useRef<(delay?: number) => void>(() => undefined);

  const applyDesired = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const hidden = typeof document !== "undefined" && document.hidden;
    const previewPlaying = Boolean(previewRef.current.playing && previewRef.current.track);

    // Video aktif: prioritas story/editor, lalu rasio terlihat terbesar.
    // Postingan biasa harus dominan (>50%) agar tidak berganti terlalu agresif.
    let activeVideo: VideoCandidate | null = null;
    for (const candidate of videoCandidatesRef.current.values()) {
      if (candidate.manual && candidate.element.paused) continue;
      if (candidate.priority <= 0 && candidate.ratio <= 0.5) continue;
      if (
        !activeVideo ||
        candidate.priority > activeVideo.priority ||
        (candidate.priority === activeVideo.priority && candidate.ratio > activeVideo.ratio)
      ) {
        activeVideo = candidate;
      }
    }
    if (hidden || previewPlaying) activeVideo = null;

    for (const candidate of videoCandidatesRef.current.values()) {
      const video = candidate.element;
      video.loop = true;
      video.playsInline = true;
      if (candidate.manual) {
        // Preview trimmer manual: intent klik user adalah sumber kebenaran.
        // Arbiter hanya memulai autoplay awal saat intent play dan tidak
        // pernah menjeda; intent pause tidak pernah diputar ulang.
        video.muted = mutedRef.current;
        if (candidate.priority > 0 && !hidden && !previewPlaying && video.paused) {
          void video.play().catch(() => undefined);
        }
        continue;
      }
      if (candidate !== activeVideo) {
        video.pause();
        continue;
      }
      video.muted = mutedRef.current;
      if (video.paused) {
        void video.play().catch((err: unknown) => {
          const name = err instanceof Error ? err.name : "";
          if (name === "NotAllowedError" && !video.muted) {
            mutedRef.current = true;
            setMuted(true);
            video.muted = true;
            void video.play().catch(() => undefined);
            scheduleApplyRef.current(0);
          }
        });
      }
    }

    let desired: MusicTrack | null = null;
    let desiredKey: string | null = null;
    let audiblePreview = false;

    if (previewPlaying) {
      desired = previewRef.current.track;
      desiredKey = "preview";
      audiblePreview = true;
    } else if (storyTrackRef.current) {
      desired = storyTrackRef.current;
      desiredKey = "story";
    } else {
      let bestRatio = 0.5;
      for (const [key, candidate] of candidatesRef.current) {
        if (candidate.ratio > bestRatio) {
          bestRatio = candidate.ratio;
          desired = candidate.track;
          desiredKey = key;
        }
      }
    }

    // Satu sumber bersuara saja: video aktif yang sudah di-unmute menang.
    if (hidden || (activeVideo && !mutedRef.current)) desired = null;

    if (!desired) {
      audio.pause();
      setActiveKey(null);
      return;
    }

    const nextMuted = audiblePreview ? false : mutedRef.current;
    if (currentSrcRef.current !== desired.previewUrl) {
      currentSrcRef.current = desired.previewUrl;
      audio.src = desired.previewUrl;
      audio.currentTime = 0;
    }
    audio.muted = nextMuted;
    setActiveKey(desiredKey);
    if (audio.paused) {
      void audio.play().catch((err: unknown) => {
        const name = err instanceof Error ? err.name : "";
        if (name === "NotAllowedError" && !audio.muted) {
          audio.muted = true;
          mutedRef.current = true;
          setMuted(true);
          void audio.play().catch(() => undefined);
          scheduleApplyRef.current(0);
        }
      });
    }
  }, []);

  const scheduleApply = useCallback((delay = 140) => {
    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    switchTimerRef.current = setTimeout(applyDesired, delay);
  }, [applyDesired]);
  scheduleApplyRef.current = scheduleApply;

  useEffect(() => {
    const audio = new Audio();
    audio.loop = true;
    audio.preload = "auto";
    audio.muted = true;
    audioRef.current = audio;
    const onVisibility = () => applyDesired();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      audio.pause();
      audio.removeAttribute("src");
      audioRef.current = null;
    };
  }, [applyDesired]);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    // Klik unmute adalah gestur user; applyDesired langsung memutar
    // video/musik aktif dengan suara dan menjeda sumber lain.
    applyDesired();
  }, [applyDesired]);

  const registerCandidate = useCallback((key: string, track: MusicTrack, ratio: number) => {
    candidatesRef.current.set(key, { track, ratio });
    scheduleApply();
  }, [scheduleApply]);

  const unregisterCandidate = useCallback((key: string) => {
    candidatesRef.current.delete(key);
    scheduleApply(0);
  }, [scheduleApply]);

  const registerVideoCandidate = useCallback((
    key: string,
    element: HTMLVideoElement,
    ratio: number,
    priority = 0,
    manual = false,
  ) => {
    videoCandidatesRef.current.set(key, { element, ratio, priority, manual });
    scheduleApply(manual || priority > 0 ? 0 : 90);
  }, [scheduleApply]);

  const unregisterVideoCandidate = useCallback((key: string) => {
    const candidate = videoCandidatesRef.current.get(key);
    candidate?.element.pause();
    videoCandidatesRef.current.delete(key);
    scheduleApply(0);
  }, [scheduleApply]);

  const setStoryTrack = useCallback((track: MusicTrack | null) => {
    storyTrackRef.current = track;
    scheduleApply(0);
  }, [scheduleApply]);

  const setPreview = useCallback((track: MusicTrack | null, playing: boolean) => {
    previewRef.current = { track, playing };
    scheduleApply(0);
  }, [scheduleApply]);

  const value = useMemo<MusicContextValue>(() => ({
    muted, toggleMute, activeKey, registerCandidate, unregisterCandidate,
    registerVideoCandidate, unregisterVideoCandidate, setStoryTrack, setPreview,
  }), [
    muted, toggleMute, activeKey, registerCandidate, unregisterCandidate,
    registerVideoCandidate, unregisterVideoCandidate, setStoryTrack, setPreview,
  ]);

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic(): MusicContextValue {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error("useMusic harus dipakai di dalam MusicProvider");
  return ctx;
}

export function MusicLine({ track, className = "" }: { track: MusicTrack; className?: string }) {
  return (
    <small className={`music-line ${className}`.trim()} title={`${track.artist} · ${track.title}`}>
      <MusicNote size={13} weight="fill" aria-hidden="true" />
      <span>{track.artist} · {track.title}</span>
      {track.explicit ? <span className="music-explicit" aria-label="Eksplisit">E</span> : null}
    </small>
  );
}


function Artwork({ src, size }: { src: string; size: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="music-artwork-fallback" style={{ width: size, height: size }} aria-hidden="true">
        <MusicNote size={Math.round(size * 0.45)} weight="fill" aria-hidden="true" />
      </span>
    );
  }
  return (
    <Image
      src={src} alt="" width={size} height={size} loading="lazy"
      onError={() => setFailed(true)}
      style={{ width: size, height: size, borderRadius: size > 40 ? 8 : 6, objectFit: "cover", flex: "none" }}
    />
  );
}

type MusicTab = "for-you" | "trending";

const MUSIC_TABS: { id: MusicTab; label: string }[] = [
  { id: "for-you", label: "Untuk Anda" },
  { id: "trending", label: "Sedang tren" },
];

/** Rekomendasi awal per tab, diambil dari pencarian iTunes yang sama. */
const TAB_QUERIES: Record<MusicTab, string[]> = {
  "for-you": ["Hindia", "Bernadya", "Billie Eilish", ".Feast", "Tinashe"],
  trending: ["Sal Priadi", "Nadin Amizah", "Bernadya", "Hindia", "Adrian Khalif"],
};


function interleave(batches: MusicTrack[][], perBatch = 4): MusicTrack[] {
  const seen = new Set<number>();
  const out: MusicTrack[] = [];
  for (let i = 0; i < perBatch; i += 1) {
    for (const batch of batches) {
      const track = batch[i];
      if (track && !seen.has(track.trackId)) {
        seen.add(track.trackId);
        out.push(track);
      }
    }
  }
  return out;
}

export function MusicPicker({
  value, onChange, rowClassName = "create-row",
}: {
  value: MusicTrack | null;
  onChange: (track: MusicTrack | null) => void;
  rowClassName?: string;
}) {
  const { setPreview } = useMusic();
  const { showToast } = useStore();
  const dragControls = useDragControls();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<MusicTab>("for-you");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MusicTrack[]>([]);
  const [tabCache, setTabCache] = useState<Partial<Record<MusicTab, MusicTrack[]>>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<number | null>(null);
  const requestRef = useRef(0);

  // Error musik tampil sebagai pop-up toast tengah, bukan kotak di daftar.
  useEffect(() => { if (error) showToast(error); }, [error, showToast]);

  const close = useCallback(() => {
    setOpen(false);
    setPreviewId(null);
    setPreview(null, false);
  }, [setPreview]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  useEffect(() => () => setPreview(null, false), [setPreview]);

  // Rekomendasi tab dimuat sekali lalu disimpan di cache selama sesi.
  useEffect(() => {
    if (!open || tabCache[tab]) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    void (async () => {
      const batches = await Promise.allSettled(
        TAB_QUERIES[tab].map(async (term) => {
          const response = await fetch(`/api/music/search?q=${encodeURIComponent(term)}`);
          const data = (await response.json()) as { results?: MusicTrack[] };
          if (!response.ok) throw new Error("gagal");
          const all = data.results ?? [];
          // Utamakan lagu artisnya sendiri, bukan lagu orang yang menyebutnya.
          const own = all.filter((t) =>
            t.artist.toLowerCase().includes(term.toLowerCase().replace(/^\./, "")));
          return own.length ? own : all;
        }),
      );
      if (cancelled) return;
      const ok = batches
        .filter((b): b is PromiseFulfilledResult<MusicTrack[]> => b.status === "fulfilled")
        .map((b) => b.value);
      if (!ok.length) {
        setError("Musik lagi tidak bisa dimuat. Coba cari manual.");
      } else {
        setTabCache((prev) => ({ ...prev, [tab]: interleave(ok) }));
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [open, tab, tabCache]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    setError(null);
    const requestId = ++requestRef.current;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/music/search?q=${encodeURIComponent(q)}`);
        const data = (await response.json()) as { results?: MusicTrack[]; error?: string };
        if (requestRef.current !== requestId) return;
        if (!response.ok) throw new Error(data.error ?? "Pencarian musik gagal.");
        setResults(data.results ?? []);
        setError(null);
      } catch (err) {
        if (requestRef.current !== requestId) return;
        setResults([]);
        setError(err instanceof Error ? err.message : "Pencarian musik gagal. Coba lagi.");
      } finally {
        if (requestRef.current === requestId) setLoading(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query, open]);

  const searching = query.trim().length >= 1;
  const displayed = searching ? results : tabCache[tab] ?? [];

  const stopPreview = () => {
    setPreviewId(null);
    setPreview(null, false);
  };

  const togglePreview = (track: MusicTrack) => {
    if (previewId === track.trackId) {
      stopPreview();
    } else {
      setPreviewId(track.trackId);
      setPreview(track, true);
    }
  };

  const selectTab = (next: MusicTab) => {
    stopPreview();
    setTab(next);
    setQuery("");
    setError(null);
  };

  const choose = (track: MusicTrack) => {
    onChange(track);
    close();
  };

  return (
    <>
      <div className={`${rowClassName} music-picker-row`}>
        <MusicNote size={23} aria-hidden="true" />
        <span className="music-picker-label">Musik</span>
        {value ? (
          <span className="music-selected">
            <Artwork src={value.artworkUrl} size={34} />
            <button type="button" className="music-selected-main" onClick={() => setOpen(true)} aria-label={`Ganti musik ${value.title} oleh ${value.artist}`}>
              <strong>{value.title}</strong>
              <small>{value.artist}</small>
            </button>
            <button type="button" className="music-remove" onClick={() => onChange(null)} aria-label="Hapus musik">
              <X size={16} weight="bold" aria-hidden="true" />
            </button>
          </span>
        ) : (
          <button type="button" className="music-add" onClick={() => setOpen(true)}>
            <span>Tambah musik</span>
            <CaretRight size={17} aria-hidden="true" />
          </button>
        )}
      </div>

      {typeof document !== "undefined" ? createPortal(
        <AnimatePresence>
          {open ? (
            <motion.div
              className="modal-backdrop music-backdrop"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={close}
            >
              <motion.div
                className="music-sheet"
                role="dialog" aria-modal="true" aria-label="Pilih musik"
                initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 34, stiffness: 340, mass: 0.9 }}
                drag="y"
                dragListener={false}
                dragControls={dragControls}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.55 }}
                dragMomentum={false}
                onDragEnd={(_, info) => {
                  if (info.offset.y > 84 || info.velocity.y > 480) close();
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  className="music-sheet-drag"
                  aria-hidden="true"
                  onPointerDown={(e) => dragControls.start(e)}
                >
                  <span className="sheet-grabber" />
                </div>
                <div className="music-search">
                  <MagnifyingGlass size={19} aria-hidden="true" />
                  <input
                    type="search" autoComplete="off" value={query}
                    onChange={(e) => { stopPreview(); setQuery(e.target.value); }}
                    placeholder="Cari..."
                    aria-label="Cari lagu atau artis"
                  />
                  {query ? (
                    <button type="button" onClick={() => setQuery("")} aria-label="Bersihkan pencarian">
                      <X size={16} weight="bold" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
                <div className="music-tabs" role="tablist" aria-label="Kategori musik">
                  {MUSIC_TABS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={!searching && tab === item.id}
                      className={!searching && tab === item.id ? "music-tab active" : "music-tab"}
                      onClick={() => selectTab(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <div className="music-results" aria-live="polite">
                  {loading && !displayed.length ? <p className="music-empty">Mencari...</p> : null}
                  {!loading && !error && searching && query.trim().length < 2 ? (
                    <p className="music-empty">Ketik minimal 2 huruf.</p>
                  ) : null}
                  {!loading && !error && searching && query.trim().length >= 2 && !displayed.length ? (
                    <p className="music-empty">Tidak ditemukan. Coba kata kunci lain.</p>
                  ) : null}
                  {displayed.map((track) => {
                    const isPreviewing = previewId === track.trackId;
                    return (
                      <div key={track.trackId} className="music-result">
                        <Artwork src={track.artworkUrl} size={52} />
                        <button type="button" className="music-result-main" onClick={() => choose(track)}>
                          <strong>
                            <span>{track.title}</span>
                            {track.explicit ? <span className="music-explicit" aria-label="Eksplisit">E</span> : null}
                          </strong>
                          <small>{track.artist} · {formatDuration(track.durationMs)}</small>
                        </button>
                        <button
                          type="button"
                          className={isPreviewing ? "music-preview-btn playing" : "music-preview-btn"}
                          onClick={() => togglePreview(track)}
                          aria-pressed={isPreviewing}
                          aria-label={isPreviewing ? `Jeda preview ${track.title}` : `Putar preview ${track.title}`}
                        >
                          {isPreviewing
                            ? <Pause size={19} weight="fill" aria-hidden="true" />
                            : <Play size={19} weight="fill" aria-hidden="true" />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>, document.body) : null}
    </>
  );
}
