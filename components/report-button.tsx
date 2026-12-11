"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle, Flag, X } from "@phosphor-icons/react";
import { reportReasons, type ReportTargetType } from "@/lib/data";
import { useStore } from "@/lib/store";

type ReportTarget = { targetType: ReportTargetType; targetId: string; targetLabel: string };

const ReportContext = createContext<((target: ReportTarget) => void) | null>(null);

/**
 * Sheet laporan dirender di level shell, bukan sebagai anak menu titik tiga.
 * Kalau sheet jadi anak menu, memilih alasan dianggap klik di luar menu,
 * menu tertutup, dan sheet ikut ter-unmount sebelum sempat dikirim.
 */
export function ReportProvider({ children }: { children: React.ReactNode }) {
  const [target, setTarget] = useState<ReportTarget | null>(null);
  const openReport = useCallback((next: ReportTarget) => setTarget(next), []);
  return (
    <ReportContext.Provider value={openReport}>
      {children}
      {typeof document !== "undefined" ? createPortal(
        <AnimatePresence>
          {target ? (
            <ReportSheet
              key={`${target.targetType}-${target.targetId}`}
              target={target}
              onClose={() => setTarget(null)}
            />
          ) : null}
        </AnimatePresence>,
        document.body,
      ) : null}
    </ReportContext.Provider>
  );
}

function ReportSheet({ target, onClose }: { target: ReportTarget; onClose: () => void }) {
  const { submitReport, showToast } = useStore();
  const [reason, setReason] = useState<string>(reportReasons[0]);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const firstRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      await submitReport({ ...target, reason, note: note.trim() });
      setSent(true);
      showToast("Laporan terkirim ke admin. Terima kasih sudah menjaga komunitas.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Laporan gagal terkirim. Coba lagi.");
    } finally {
      setSending(false);
    }
  };

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      // Hanya tap tepat di luar sheet yang menutup; memilih alasan atau
      // mengetik catatan di dalam sheet tidak boleh menutupnya.
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        className="modal-card report-sheet"
        role="dialog" aria-modal="true" aria-labelledby={`report-title-${target.targetId}`}
        initial={{ opacity: 0, y: 26, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <span className="sheet-grabber" aria-hidden="true" />
        <div className="modal-head report-head">
          <h2 id={`report-title-${target.targetId}`}>Laporkan ke admin</h2>
          <button type="button" className="icon-btn report-close" onClick={onClose} aria-label="Tutup form laporan">
            <X size={19} aria-hidden="true" />
          </button>
        </div>
        {sent ? (
          <div className="report-sent">
            <CheckCircle size={40} weight="duotone" color="currentColor" aria-hidden="true" />
            <p><strong>Laporan terkirim.</strong></p>
            <p className="muted">Admin akan mengeceknya dari panel moderasi. Identitas pelapor tidak ditampilkan ke orang yang dilaporkan.</p>
            <button type="button" className="btn btn-primary full" onClick={onClose}>Selesai</button>
          </div>
        ) : (
          <form className="report-form" onSubmit={submit}>
            <p className="report-target" title={target.targetLabel}>{target.targetLabel}</p>
            <fieldset className="report-fieldset">
              <legend>Alasan laporan</legend>
              <div className="report-reasons">
                {reportReasons.map((item, i) => (
                  <label key={item} className={reason === item ? "report-reason active" : "report-reason"}>
                    <input
                      ref={i === 0 ? firstRef : undefined}
                      type="radio" name={`reason-${target.targetId}`} value={item}
                      checked={reason === item} onChange={() => setReason(item)}
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="report-note">
              <label htmlFor={`report-note-${target.targetId}`}>Catatan (boleh kosong)</label>
              <textarea
                id={`report-note-${target.targetId}`} value={note} onChange={(e) => setNote(e.target.value)}
                maxLength={400} rows={2} placeholder="Ceritakan singkat apa yang mengganggu."
              />
            </div>
            {error ? <p className="form-error" role="alert">{error}</p> : null}
            <button type="submit" className="btn btn-primary full report-submit" disabled={sending}>
              <Flag size={19} weight="fill" aria-hidden="true" />
              {sending ? "Mengirim..." : "Kirim laporan"}
            </button>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}

export function ReportButton({
  targetType, targetId, targetLabel, compact = false, variant, label = "Laporkan",
}: ReportTarget & { compact?: boolean; variant?: "text"; label?: string }) {
  const openReport = useContext(ReportContext);
  const [localTarget, setLocalTarget] = useState<ReportTarget | null>(null);
  const target = { targetType, targetId, targetLabel };
  return (
    <>
      <button
        type="button"
        className={variant === "text" ? "comment-action-report" : compact ? "report-link" : "btn btn-outline btn-small"}
        onClick={() => (openReport ? openReport(target) : setLocalTarget(target))}
        aria-haspopup="dialog"
        aria-label={`Laporkan ${targetLabel}`}
      >
        {variant === "text" ? null : <Flag size={compact ? 16 : 18} aria-hidden="true" />}
        {label}
      </button>
      {!openReport && typeof document !== "undefined" ? createPortal(
        <AnimatePresence>
          {localTarget ? (
            <ReportSheet target={localTarget} onClose={() => setLocalTarget(null)} />
          ) : null}
        </AnimatePresence>,
        document.body,
      ) : null}
    </>
  );
}
