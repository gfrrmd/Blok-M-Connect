"use client";

import { useEffect, useRef, useState } from "react";
import { Check, X } from "@phosphor-icons/react";

// Rasio story dikunci 9:16 sesuai pilihan pemilik.
export const STORY_ASPECT = 9 / 16;

export type CropOption = { label: string; aspect: number };

export function ImageCropper({
  src, options, initialAspect, onDone, onCancel,
}: {
  src: string;
  options: CropOption[];
  initialAspect?: number;
  onDone: (file: File, previewUrl: string, aspect: number) => void;
  onCancel: () => void;
}) {
  const [aspect, setAspect] = useState(initialAspect ?? options[0].aspect);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [busy, setBusy] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: number; startX: number; startY: number; ox: number; oy: number } | null>(null);
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);

  useEffect(() => { setOffset({ x: 0, y: 0 }); setZoom(1); }, [aspect, src]);

  const frameW = 340;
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

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY, ox: clamped.x, oy: clamped.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    setOffset({ x: d.ox + (e.clientX - d.startX), y: d.oy + (e.clientY - d.startY) });
  };
  const endDrag = () => { dragRef.current = null; };

  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length !== 2) return;
    const [a, b] = [e.touches[0], e.touches[1]];
    const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (!pinchRef.current) pinchRef.current = { dist, zoom };
    else setZoom(Math.min(3, Math.max(1, pinchRef.current.zoom * (dist / pinchRef.current.dist))));
  };

  const exportCrop = async () => {
    setBusy(true);
    try {
      const img = new Image();
      img.src = src;
      await img.decode();
      const outW = 1080;
      const outH = Math.round(outW / aspect);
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
      const file = new File([blob], `crop-${Date.now()}.jpg`, { type: "image/jpeg" });
      onDone(file, URL.createObjectURL(blob), aspect);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cropper" role="dialog" aria-label="Potong foto">
      <div className="cropper-head">
        <strong>Potong foto</strong>
        <span className="muted">Geser untuk atur posisi</span>
      </div>
      {options.length > 1 ? (
        <div className="chip-row" role="group" aria-label="Pilih rasio" style={{ paddingBottom: 10 }}>
          {options.map((opt) => (
            <button key={opt.label} type="button" className={aspect === opt.aspect ? "chip active" : "chip"} aria-pressed={aspect === opt.aspect} onClick={() => setAspect(opt.aspect)}>
              {opt.label}
            </button>
          ))}
        </div>
      ) : null}
      <div
        ref={frameRef}
        className="cropper-frame"
        style={{ width: frameW, height: frameH, maxWidth: "100%" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onTouchMove={onTouchMove}
        onTouchEnd={() => { pinchRef.current = null; }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src} alt="Foto yang sedang dipotong" draggable={false}
          onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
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
      <div className="card-actions" style={{ justifyContent: "flex-end" }}>
        <button type="button" className="btn btn-outline btn-small" onClick={onCancel}>
          <X size={17} aria-hidden="true" /> Batal
        </button>
        <button type="button" className="btn btn-primary btn-small" onClick={exportCrop} disabled={busy || !natural.w}>
          <Check size={17} weight="bold" aria-hidden="true" /> {busy ? "Memotong..." : "Pakai foto ini"}
        </button>
      </div>
    </div>
  );
}
