"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type RefObject } from "react";
import { Pause, Play, SpeakerHigh, SpeakerSlash, UploadSimple } from "@phosphor-icons/react";
import {
  cloudinaryVideoPoster,
  formatVideoDuration,
  formatVideoTimestamp,
  normalizeVideoSegment,
  videoFramingStyle,
  type VideoFraming,
} from "@/lib/video";
import { useMusic } from "./music";

export interface VideoRatioOption {
  label: string;
  aspect: number;
}

/** Paksa playback hanya di segmen terpilih dan loop kembali ke awal segmen. */
export function useVideoSegment(
  videoRef: RefObject<HTMLVideoElement | null>,
  startSeconds?: number,
  endSeconds?: number,
) {
  const start = Math.max(0, startSeconds ?? 0);
  const end = endSeconds && endSeconds > start ? endSeconds : undefined;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const seekToStart = () => {
      if (video.currentTime < start || (end && video.currentTime >= end)) {
        try { video.currentTime = start; } catch { /* metadata belum siap */ }
      }
    };
    const onTimeUpdate = () => {
      if (!video.paused && end && video.currentTime >= end - 0.03) {
        try { video.currentTime = start; } catch { /* abaikan */ }
        if (!video.paused) void video.play().catch(() => undefined);
      }
    };
    video.addEventListener("loadedmetadata", seekToStart);
    video.addEventListener("play", seekToStart);
    video.addEventListener("timeupdate", onTimeUpdate);
    if (video.readyState >= 1) seekToStart();
    return () => {
      video.removeEventListener("loadedmetadata", seekToStart);
      video.removeEventListener("play", seekToStart);
      video.removeEventListener("timeupdate", onTimeUpdate);
    };
  }, [videoRef, start, end]);
}

/**
 * Editor video: rasio, fokus/zoom, dan trimmer segmen langsung di web.
 * File sumber tidak diubah; yang disimpan hanya awal dan akhir segmen.
 */
export function VideoEditor({
  src,
  aspect,
  options,
  framing,
  maxSegmentSeconds,
  onAspectChange,
  onFramingChange,
  onReplace,
  compact = false,
}: {
  src: string;
  aspect: number;
  options: VideoRatioOption[];
  framing: VideoFraming;
  maxSegmentSeconds: number;
  onAspectChange?: (aspect: number) => void;
  onFramingChange: (framing: VideoFraming) => void;
  onReplace: () => void;
  compact?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: number; x: number; y: number; focusX: number; focusY: number } | null>(null);
  const { muted, toggleMute, registerVideoCandidate, unregisterVideoCandidate } = useMusic();
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const candidateKey = `video-editor-${reactId}`;
  const [playing, setPlaying] = useState(true);
  const desiredPlayingRef = useRef(true);
  const sourceDuration = Math.max(
    framing.sourceDurationSeconds ?? framing.trimEndSeconds ?? framing.durationSeconds ?? maxSegmentSeconds,
    0.1,
  );
  const segment = normalizeVideoSegment(
    sourceDuration,
    maxSegmentSeconds,
    framing.trimStartSeconds ?? 0,
    framing.trimEndSeconds ?? Math.min(sourceDuration, maxSegmentSeconds),
  );
  const start = segment.trimStartSeconds;
  const end = segment.trimEndSeconds;
  const selectedDuration = segment.durationSeconds;

  useVideoSegment(videoRef, start, end);
  const videoStyle = useMemo(() => {
    const style = videoFramingStyle(framing);
    // Tanpa zoom, transform/layer GPU permanen membuat frame berkedip di
    // sebagian Chrome Android saat pause/play. Zoom tetap memakai scale.
    return framing.zoom > 1.001 ? style : { ...style, transform: "none" };
  }, [framing]);

  // Daftarkan kandidat yang sama tanpa unregister setiap play/pause berubah.
  // Unregister menjeda elemen; cleanup di setiap perubahan playing membuat
  // arbiter memutar lagi dan preview berkedip play-pause terus-menerus.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    registerVideoCandidate(candidateKey, video, playing ? 1 : 0, playing ? 2 : -1, true);
  }, [candidateKey, playing, registerVideoCandidate, src]);

  useEffect(() => () => unregisterVideoCandidate(candidateKey), [candidateKey, unregisterVideoCandidate]);

  const paintPlayhead = useCallback((seconds: number) => {
    const track = trackRef.current;
    if (!track) return;
    const percent = Math.min(100, Math.max(0, (seconds / sourceDuration) * 100));
    track.style.setProperty("--trim-playhead", `${percent}%`);
  }, [sourceDuration]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let frame = 0;
    const tick = () => {
      paintPlayhead(video.currentTime);
      if (!video.paused) frame = requestAnimationFrame(tick);
    };
    const startTick = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tick);
    };
    const stopTick = () => {
      cancelAnimationFrame(frame);
      paintPlayhead(video.currentTime);
    };
    paintPlayhead(video.currentTime || start);
    video.addEventListener("play", startTick);
    video.addEventListener("pause", stopTick);
    video.addEventListener("seeked", stopTick);
    if (!video.paused) startTick();
    return () => {
      cancelAnimationFrame(frame);
      video.removeEventListener("play", startTick);
      video.removeEventListener("pause", stopTick);
      video.removeEventListener("seeked", stopTick);
    };
  }, [paintPlayhead, src, start]);

  const clampFocus = (value: number) => Math.min(100, Math.max(0, value));

  const updateSegment = useCallback((nextStart: number, nextEnd: number, seekTo?: number) => {
    const next = normalizeVideoSegment(sourceDuration, maxSegmentSeconds, nextStart, nextEnd);
    onFramingChange({
      ...framing,
      sourceDurationSeconds: sourceDuration,
      trimStartSeconds: next.trimStartSeconds,
      trimEndSeconds: next.trimEndSeconds,
      durationSeconds: next.durationSeconds,
    });
    const video = videoRef.current;
    if (video) {
      try { video.currentTime = seekTo ?? next.trimStartSeconds; } catch { /* abaikan */ }
      paintPlayhead(seekTo ?? next.trimStartSeconds);
      if (desiredPlayingRef.current) {
        void video.play().catch(() => undefined);
      }
    }
  }, [framing, maxSegmentSeconds, onFramingChange, paintPlayhead, sourceDuration]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (desiredPlayingRef.current) {
      desiredPlayingRef.current = false;
      setPlaying(false);
      registerVideoCandidate(candidateKey, video, 0, -1, true);
      video.pause();
    } else {
      desiredPlayingRef.current = true;
      setPlaying(true);
      registerVideoCandidate(candidateKey, video, 1, 2, true);
      if (video.currentTime < start || video.currentTime >= end - 0.05) {
        try { video.currentTime = start; } catch { /* abaikan */ }
        paintPlayhead(start);
      }
      void video.play().catch(() => {
        desiredPlayingRef.current = false;
        setPlaying(false);
      });
    }
  };

  const startPercent = (start / sourceDuration) * 100;
  const endPercent = (end / sourceDuration) * 100;

  return (
    <div className={compact ? "video-editor compact" : "video-editor"}>
      {options.length > 1 ? (
        <div className="video-ratio-row" role="group" aria-label="Rasio video">
          {options.map((option) => (
            <button
              key={option.label}
              type="button"
              className={Math.abs(aspect - option.aspect) < 0.01 ? "chip active" : "chip"}
              onClick={() => onAspectChange?.(option.aspect)}
              aria-pressed={Math.abs(aspect - option.aspect) < 0.01}
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : null}

      <div
        className="video-editor-frame"
        style={{ aspectRatio: aspect }}
        onPointerDown={(event) => {
          dragRef.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            focusX: framing.focusX,
            focusY: framing.focusY,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current;
          if (!drag || drag.id !== event.pointerId) return;
          const rect = event.currentTarget.getBoundingClientRect();
          onFramingChange({
            ...framing,
            focusX: clampFocus(drag.focusX - ((event.clientX - drag.x) / Math.max(rect.width, 1)) * 100),
            focusY: clampFocus(drag.focusY - ((event.clientY - drag.y) / Math.max(rect.height, 1)) * 100),
          });
        }}
        onPointerUp={() => { dragRef.current = null; }}
        onPointerCancel={() => { dragRef.current = null; }}
      >
        <video
          ref={videoRef}
          src={src}
          autoPlay
          muted={muted}
          playsInline
          preload="auto"
          controls={false}
          disablePictureInPicture
          draggable={false}
          style={videoStyle}
          aria-label="Preview video, geser untuk mengatur posisi"
          onPlay={() => { if (desiredPlayingRef.current) setPlaying(true); }}
          onPause={() => { if (!desiredPlayingRef.current) setPlaying(false); }}
        />
        <span className="video-editor-hint">Geser posisi</span>
        <button
          type="button"
          className="post-mute-btn video-editor-mute"
          onClick={(event) => { event.stopPropagation(); toggleMute(); }}
          onPointerDown={(event) => event.stopPropagation()}
          aria-pressed={!muted}
          aria-label={muted ? "Nyalakan suara video" : "Bisukan video"}
        >
          {muted
            ? <SpeakerSlash size={18} weight="fill" aria-hidden="true" />
            : <SpeakerHigh size={18} weight="fill" aria-hidden="true" />}
        </button>
      </div>

      <div className="video-trimmer" data-no-swipe>
        <div className="video-trimmer-head">
          <button
            type="button"
            className="video-trimmer-play"
            onClick={togglePlay}
            aria-label={playing ? "Jeda preview segmen" : "Putar preview segmen"}
          >
            <span className={playing ? "video-trimmer-icon active" : "video-trimmer-icon"} aria-hidden="true">
              <Pause size={15} weight="fill" aria-hidden="true" />
            </span>
            <span className={!playing ? "video-trimmer-icon active" : "video-trimmer-icon"} aria-hidden="true">
              <Play size={15} weight="fill" aria-hidden="true" />
            </span>
          </button>
          <span className="video-trimmer-label">Potong video</span>
          <span className="video-trimmer-time">
            {formatVideoTimestamp(start)}–{formatVideoTimestamp(end)} · {formatVideoDuration(selectedDuration)}
          </span>
        </div>
        <div
          ref={trackRef}
          className="video-trimmer-track"
          style={{
            "--trim-start": `${startPercent}%`,
            "--trim-end": `${endPercent}%`,
          } as React.CSSProperties}
        >
          <span className="video-trimmer-selection" aria-hidden="true" />
          <span className="video-trimmer-playhead" aria-hidden="true" />
          <input
            type="range"
            min="0"
            max={sourceDuration}
            step="0.1"
            value={start}
            aria-label="Awal potongan video"
            onChange={(event) => updateSegment(Number(event.target.value), end)}
          />
          <input
            type="range"
            min="0"
            max={sourceDuration}
            step="0.1"
            value={end}
            aria-label="Akhir potongan video"
            onChange={(event) => updateSegment(start, Number(event.target.value), Math.max(start, Number(event.target.value) - 2))}
          />
        </div>
        <div className="video-trimmer-scale" aria-hidden="true">
          <span>0:00</span>
          <span>maks {maxSegmentSeconds} detik</span>
          <span>{formatVideoTimestamp(sourceDuration)}</span>
        </div>
      </div>

      <div className="video-editor-controls">
        <label>
          <span>Zoom</span>
          <input
            type="range"
            min="1"
            max="3"
            step="0.01"
            value={framing.zoom}
            onChange={(event) => onFramingChange({ ...framing, zoom: Number(event.target.value) })}
            aria-label="Zoom video"
          />
        </label>
        <button type="button" className="video-replace" onClick={onReplace}>
          <UploadSimple size={16} aria-hidden="true" /> Ganti
        </button>
      </div>
    </div>
  );
}

/** Thumbnail grid selalu diam: frame awal segmen, ikon video, dan durasi segmen. */
export function VideoThumbnail({
  src,
  alt,
  durationSeconds,
  trimStartSeconds = 0,
  trimEndSeconds,
  framing,
}: {
  src: string;
  alt: string;
  durationSeconds?: number;
  trimStartSeconds?: number;
  trimEndSeconds?: number;
  framing?: Partial<VideoFraming> | null;
}) {
  const [loadedDuration, setLoadedDuration] = useState<number | undefined>(durationSeconds);
  const segmentDuration = durationSeconds
    ?? (trimEndSeconds && trimEndSeconds > trimStartSeconds ? trimEndSeconds - trimStartSeconds : loadedDuration);
  const poster = cloudinaryVideoPoster(src, trimStartSeconds + 0.1);
  const duration = formatVideoDuration(segmentDuration);

  return (
    <span className="video-thumbnail">
      {poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt={alt} loading="lazy" draggable={false} style={videoFramingStyle(framing)} />
      ) : (
        <video
          src={src}
          muted
          playsInline
          preload="metadata"
          draggable={false}
          style={videoFramingStyle(framing)}
          aria-label={alt}
          onLoadedMetadata={(event) => {
            const video = event.currentTarget;
            video.pause();
            if (Number.isFinite(video.duration) && !durationSeconds && !trimEndSeconds) {
              setLoadedDuration(video.duration);
            }
            try {
              video.currentTime = Math.min(
                trimStartSeconds + 0.1,
                Math.max(0, video.duration - 0.05),
              );
            } catch { /* abaikan */ }
          }}
          onSeeked={(event) => event.currentTarget.pause()}
        />
      )}
      <span className="video-thumbnail-badge" aria-hidden="true">
        <Play size={13} weight="fill" aria-hidden="true" />
        {duration ? <span>{duration}</span> : null}
      </span>
    </span>
  );
}
