"use client";

import type { CSSProperties } from "react";

export const MAX_POST_VIDEO_SECONDS = 60;
export const MAX_STORY_VIDEO_SECONDS = 15;

export interface VideoMetadata {
  durationSeconds: number;
  width: number;
  height: number;
}

export interface VideoFraming {
  durationSeconds?: number;
  sourceDurationSeconds?: number;
  trimStartSeconds?: number;
  trimEndSeconds?: number;
  focusX: number;
  focusY: number;
  zoom: number;
}

export const defaultVideoFraming: VideoFraming = { focusX: 50, focusY: 50, zoom: 1 };

export function formatVideoDuration(seconds?: number | null): string | null {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return null;
  const total = Math.max(1, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

/** Baca metadata dari file lokal sebelum file diterima/diunggah. */
export function readVideoMetadata(file: File): Promise<VideoMetadata> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      fn();
    };
    const timer = window.setTimeout(() => {
      finish(() => reject(new Error("Durasi video belum bisa dibaca. Coba file MP4 atau WebM lain.")));
    }, 12000);

    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.onloadedmetadata = () => {
      const durationSeconds = video.duration;
      if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
        finish(() => reject(new Error("Durasi video belum bisa dibaca. Coba file MP4 atau WebM lain.")));
        return;
      }
      finish(() => resolve({
        durationSeconds,
        width: video.videoWidth,
        height: video.videoHeight,
      }));
    };
    video.onerror = () => {
      finish(() => reject(new Error("Video belum bisa dibaca browser. Coba file MP4 atau WebM lain.")));
    };
    video.src = url;
  });
}

export function initialVideoSegment(sourceDurationSeconds: number, maxSeconds: number) {
  const end = Math.min(sourceDurationSeconds, maxSeconds);
  return { trimStartSeconds: 0, trimEndSeconds: end, durationSeconds: end };
}

export function normalizeVideoSegment(
  sourceDurationSeconds: number,
  maxSeconds: number,
  start: number,
  end: number,
) {
  const source = Math.max(0.1, sourceDurationSeconds || maxSeconds);
  const minLength = Math.min(1, source);
  let nextStart = Math.min(Math.max(0, start), Math.max(0, source - minLength));
  let nextEnd = Math.min(Math.max(nextStart + minLength, end), source);
  if (nextEnd - nextStart > maxSeconds) nextEnd = nextStart + maxSeconds;
  if (nextEnd > source) {
    nextEnd = source;
    nextStart = Math.max(0, nextEnd - maxSeconds);
  }
  return {
    trimStartSeconds: nextStart,
    trimEndSeconds: nextEnd,
    durationSeconds: nextEnd - nextStart,
  };
}

export function formatVideoTimestamp(seconds?: number | null): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** Poster diam dari Cloudinary; URL non-Cloudinary memakai frame video yang dijeda. */
export function cloudinaryVideoPoster(url: string, startSeconds = 0): string | undefined {
  if (!url.includes("res.cloudinary.com") || !url.includes("/video/upload/")) return undefined;
  const offset = Math.max(0, Number.isFinite(startSeconds) ? startSeconds : 0).toFixed(2);
  const transformed = url.replace("/video/upload/", `/video/upload/so_${offset},f_jpg,q_auto,w_640,c_limit/`);
  return transformed.replace(/\.(mp4|mov|webm|m4v)(\?.*)?$/i, ".jpg$2");
}

export function videoFramingStyle(framing?: Partial<VideoFraming> | null): CSSProperties {
  const focusX = Math.min(100, Math.max(0, framing?.focusX ?? 50));
  const focusY = Math.min(100, Math.max(0, framing?.focusY ?? 50));
  const zoom = Math.min(3, Math.max(1, framing?.zoom ?? 1));
  return {
    objectPosition: `${focusX}% ${focusY}%`,
    transform: zoom > 1 ? `scale(${zoom})` : undefined,
    transformOrigin: `${focusX}% ${focusY}%`,
  };
}
