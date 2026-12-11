"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Play, SpeakerHigh, SpeakerSlash, UploadSimple } from "@phosphor-icons/react";
import {
  cloudinaryVideoPoster,
  formatVideoDuration,
  videoFramingStyle,
  type VideoFraming,
} from "@/lib/video";
import { useMusic } from "./music";

export interface VideoRatioOption {
  label: string;
  aspect: number;
}

/**
 * Editor video ringan: rasio sama seperti foto, geser untuk fokus,
 * slider untuk zoom. Hasilnya disimpan sebagai framing, file asli tidak diubah.
 */
export function VideoEditor({
  src,
  aspect,
  options,
  framing,
  onAspectChange,
  onFramingChange,
  onReplace,
  compact = false,
}: {
  src: string;
  aspect: number;
  options: VideoRatioOption[];
  framing: VideoFraming;
  onAspectChange?: (aspect: number) => void;
  onFramingChange: (framing: VideoFraming) => void;
  onReplace: () => void;
  compact?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const dragRef = useRef<{ id: number; x: number; y: number; focusX: number; focusY: number } | null>(null);
  const { muted, toggleMute, registerVideoCandidate, unregisterVideoCandidate } = useMusic();
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const candidateKey = `video-editor-${reactId}`;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    registerVideoCandidate(candidateKey, video, 1, 2);
    return () => unregisterVideoCandidate(candidateKey);
  }, [candidateKey, registerVideoCandidate, src, unregisterVideoCandidate]);

  const clampFocus = (value: number) => Math.min(100, Math.max(0, value));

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
          // Menggeser video ke kanan berarti fokus bergerak ke kiri frame.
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
          loop
          playsInline
          preload="auto"
          draggable={false}
          style={videoFramingStyle(framing)}
          aria-label="Preview video, geser untuk mengatur posisi"
        />
        <span className="video-editor-hint">Geser untuk atur posisi</span>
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

/** Thumbnail grid selalu diam: poster/frame pertama, ikon video, dan durasi. */
export function VideoThumbnail({
  src,
  alt,
  durationSeconds,
  framing,
}: {
  src: string;
  alt: string;
  durationSeconds?: number;
  framing?: Partial<VideoFraming> | null;
}) {
  const [loadedDuration, setLoadedDuration] = useState<number | undefined>(durationSeconds);
  const poster = cloudinaryVideoPoster(src);
  const duration = formatVideoDuration(durationSeconds ?? loadedDuration);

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
            if (Number.isFinite(video.duration)) setLoadedDuration(video.duration);
            // Frame sedikit setelah awal biasanya bukan frame hitam.
            try { video.currentTime = Math.min(0.1, Math.max(0, video.duration - 0.05)); } catch { /* abaikan */ }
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
