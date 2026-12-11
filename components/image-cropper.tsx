"use client";

import { useEffect, useRef, useState } from "react";
import { UploadSimple } from "@phosphor-icons/react";

// Rasio story dikunci 9:16 sesuai pilihan pemilik.
export const STORY_ASPECT = 9 / 16;

export type CropOption = { label: string; aspect: number };
export type CropResult = { file: File; previewUrl: string; aspect: number };

// Dimensi output yang rasionya persis aspect (mis. 16:9 -> 1152x648),
// bukan 1080x608 yang rasionya meleset dari 16:9.
function outputSize(aspect: number) {
  let best = { w: 1080, h: Math.round(1080 / aspect) };
  let bestScore = Infinity;
  for (let w = 960; w <= 1440; w += 1) {
    const h = Math.round(w / aspect);
    const score = Math.abs(w / h - aspect) * 100000 + Math.abs(w - 1080);
    if (score < bestScore) { bestScore = score; best = { w, h }; }
  }
  return best;
}

/**
 * Crop inline yang langsung tersimpan (auto-apply): setiap geser, pinch,
 * slider zoom, atau ganti rasio otomatis mengekspor hasil crop terbaru lewat
 * onChange, tanpa tombol centang/Batal. onPendingChange memberi promise hasil
 * crop terbaru supaya tombol Bagikan/Simpan bisa menunggu crop yang sedang
 * diproses dan memakai hasil paling baru.
 */
export function ImageCropper({
  src, options, initialAspect, maxFrameWidth = 340,
  onChange, onPendingChange, onReplace, onError,
}: {
  src: string;
  options: CropOption[];
  initialAspect?: number;
  maxFrameWidth?: number;
  onChange: (result: CropResult) => void;
  onPendingChange?: (pending: Promise<CropResult> | null) => void;
  onReplace?: () => void;
  onError?: (message: string) => void;
}) {
  const [aspect, setAspect] = useState(initialAspect ?? options[0].aspect);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [naturalState, setNaturalState] = useState({ src: "", w: 0, h: 0 });
  const natural = naturalState.src === src ? naturalState : { w: 0, h: 0 };
  const [frameW, setFrameW] = useState(Math.min(340, maxFrameWidth));
  const rootRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const dragRef = useRef<{ id: number; startX: number; startY: number; ox: number; oy: number } | null>(null);
  const pinchRef = useRef<{ dist: number; zoom: number; midX: number; midY: number; ox: number; oy: number } | null>(null);
  const seqRef = useRef(0);
  const pendingRef = useRef<{ resolve: (r: CropResult) => void; reject: (e: unknown) => void } | null>(null);
  const callbacksRef = useRef({ onChange, onPendingChange, onError });
  callbacksRef.current = { onChange, onPendingChange, onError };

  useEffect(() => { setOffset({ x: 0, y: 0 }); setZoom(1); }, [src]);
  useEffect(() => { setOffset({ x: 0, y: 0 }); setZoom(1); }, [aspect]);

  // Lebar frame mengikuti wadah (maks maxFrameWidth) supaya rasio frame yang
  // terlihat sama persis dengan rasio hasil crop di layar sempit sekalipun.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const update = () => setFrameW(Math.max(140, Math.min(maxFrameWidth, root.clientWidth)));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    return () => observer.disconnect();
  }, [maxFrameWidth]);

  const frameH = frameW / aspect;
  const baseScale = natural.w ? Math.max(frameW / natural.w, frameH / natural.h) : 1;
  const scale = baseScale * zoom;
  const imgW = natural.w * scale;
  const imgH = natural.h * scale;
  const maxX = Math.max(0, (imgW - frameW) / 2);
  const maxY = Math.max(0, (imgH - frameH) / 2);
  const clamped = {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
  const clampedRef = useRef(clamped);
  clampedRef.current = clamped;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  // Auto-apply: jadwalkan ekspor crop terbaru (debounce singkat) setiap kali
  // posisi/zoom/rasio berubah, termasuk ekspor awal begitu foto termuat.
  useEffect(() => { if (!natural.w) return;
    const seq = ++seqRef.current;
    let resolveFn!: (r: CropResult) => void;
    let rejectFn!: (e: unknown) => void;
    const pending = new Promise<CropResult>((resolve, reject) => { resolveFn = resolve; rejectFn = reject; });
    pending.catch(() => { /* penunggu utama tetap menerima penolakan lewat await */ });
    pendingRef.current = { resolve: resolveFn, reject: rejectFn }; callbacksRef.current.onPendingChange?.(pending);

    const timer = setTimeout(async () => {
      try {
        // Pakai elemen img yang sama dengan yang tampil di frame agar
        // orientasi EXIF dan dimensi naturalnya identik dengan yang dilihat.
        const img = imgRef.current;
        if (!img) throw new Error("Foto belum termuat");
        await img.decode();
        const { w: outW, h: outH } = outputSize(aspect);
        const canvas = document.createElement("canvas");
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas tidak tersedia");
        const ratio = outW / frameW;
        const drawW = imgW * ratio;
        const drawH = imgH * ratio;
        const dx = (outW - drawW) / 2 + clamped.x * ratio;
        const dy = (outH - drawH) / 2 + clamped.y * ratio;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
        if (!blob) throw new Error("Gagal memotong foto");
        const result: CropResult = {
          file: new File([blob], `crop-${Date.now()}.jpg`, { type: "image/jpeg" }),
          previewUrl: URL.createObjectURL(blob),
          aspect,
        }; if (seq === seqRef.current) callbacksRef.current.onChange(result);
        resolveFn(result);
      } catch (err) {
        if (seq === seqRef.current) {
          callbacksRef.current.onError?.(err instanceof Error ? err.message : "Gagal memotong foto");
        }
        rejectFn(err);
      }
    }, 180);
    return () => clearTimeout(timer);
    // clamped/imgW/imgH turunan dari state di bawah; cukup pantau sumbernya.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [natural.w, natural.h, aspect, zoom, offset.x, offset.y, frameW, src]);

  // Cropper dilepas: pending yang belum selesai ditolak agar penunggu tidak
  // menggantung selamanya.
  useEffect(() => () => {
    seqRef.current += 1;
    pendingRef.current?.reject(new Error("Crop dibatalkan"));
    pendingRef.current = null;
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      pinchRef.current = {
        dist: Math.hypot(a.x - b.x, a.y - b.y),
        zoom: zoomRef.current,
        midX: (a.x + b.x) / 2,
        midY: (a.y + b.y) / 2,
        ox: clampedRef.current.x,
        oy: clampedRef.current.y,
      };
      dragRef.current = null;
    } else {
      dragRef.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY, ox: clampedRef.current.x, oy: clampedRef.current.y };
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2 && pinchRef.current) {
      const [a, b] = [...pointersRef.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const pinch = pinchRef.current;
      if (pinch.dist > 0) {
        setZoom(Math.min(3, Math.max(1, pinch.zoom * (dist / pinch.dist))));
      }
      setOffset({
        x: pinch.ox + ((a.x + b.x) / 2 - pinch.midX),
        y: pinch.oy + ((a.y + b.y) / 2 - pinch.midY),
      });
      return;
    }
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    setOffset({ x: d.ox + (e.clientX - d.startX), y: d.oy + (e.clientY - d.startY) });
  };

  const endPointer = (e: React.PointerEvent) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 1) {
      // Sisa satu jari: mulai drag baru dari posisi jari itu agar foto tidak melompat.
      const [[id, pos]] = [...pointersRef.current.entries()];
      dragRef.current = { id, startX: pos.x, startY: pos.y, ox: clampedRef.current.x, oy: clampedRef.current.y };
    } else if (pointersRef.current.size === 0) {
      dragRef.current = null;
    }
  };

  return (
    <div ref={rootRef} className="cropper" role="region" aria-label="Potong foto">
      <div className="cropper-head">
        <strong>Potong foto</strong>
        <span className="muted">Geser atau cubit untuk atur</span>
        {onReplace ? (
          <button type="button" className="cropper-replace" onClick={onReplace}>
            <UploadSimple size={16} aria-hidden="true" /> Ganti
          </button>
        ) : null}
      </div>
      {options.length > 1 ? (
        <div className="chip-row cropper-ratios" role="group" aria-label="Pilih rasio">
          {options.map((opt) => (
            <button key={opt.label} type="button" className={aspect === opt.aspect ? "chip active" : "chip"} aria-pressed={aspect === opt.aspect} onClick={() => setAspect(opt.aspect)}>
              {opt.label}
            </button>
          ))}
        </div>
      ) : null}
      <div
        className="cropper-frame"
        style={{ width: frameW, height: frameH, maxWidth: "100%" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={(node) => {
            imgRef.current = node;
            // Foto dari cache bisa selesai dimuat sebelum onLoad terpasang.
            if (node?.complete && node.naturalWidth && naturalState.src !== src) {
              setNaturalState({ src, w: node.naturalWidth, h: node.naturalHeight });
            }
          }}
          src={src} alt="Foto yang sedang dipotong" draggable={false}
          onLoad={(e) => setNaturalState({ src, w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          style={{
            width: imgW || "100%", height: imgH || "100%",
            transform: `translate(calc(-50% + ${clamped.x}px), calc(-50% + ${clamped.y}px))`,
          }}
        />
        <span className="cropper-grid" aria-hidden="true" />
      </div>
      <label className="cropper-zoom">
        <span>Zoom</span>
        <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="Zoom foto" />
      </label>
    </div>
  );
}
