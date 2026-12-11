"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ShieldWarning, SignOut, Trash, WarningCircle } from "@phosphor-icons/react";

export type ConfirmIcon = "trash" | "logout" | "shield" | "warning";

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loadingLabel?: string;
  icon?: ConfirmIcon;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

type ConfirmFn = (options: ConfirmOptions) => void;

const ConfirmContext = createContext<ConfirmFn | null>(null);

export function useConfirm(): ConfirmFn {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm harus dipakai di dalam ConfirmProvider.");
  return confirm;
}

const icons = {
  trash: Trash,
  logout: SignOut,
  shield: ShieldWarning,
  warning: WarningCircle,
} as const;

/**
 * Modal konfirmasi desain Blok M Connect untuk semua aksi penting.
 * Menggantikan popup bawaan browser agar tampilan dan copy tetap konsisten.
 */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const open = useCallback((next: ConfirmOptions) => {
    restoreFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    busyRef.current = false;
    setBusy(false);
    setOptions(next);
  }, []);

  const close = useCallback(() => {
    if (busyRef.current) return;
    setOptions(null);
    window.setTimeout(() => restoreFocusRef.current?.focus(), 0);
  }, []);

  const cancel = useCallback(() => {
    if (busyRef.current) return;
    options?.onCancel?.();
    close();
  }, [close, options]);

  useEffect(() => {
    if (!options) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => cancelRef.current?.focus(), 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        cancel();
      }
      if (e.key === "Tab") {
        const first = cancelRef.current;
        const last = confirmRef.current;
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKey, true);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = previousOverflow;
    };
  }, [cancel, options]);

  const submit = async () => {
    if (!options || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await options.onConfirm();
      busyRef.current = false;
      setBusy(false);
      close();
    } catch {
      // Aksi yang gagal biasanya sudah menampilkan toast. Modal ditutup
      // agar pengguna bisa mencoba lagi dari konteks semula.
      busyRef.current = false;
      setBusy(false);
      close();
    }
  };

  const Icon = icons[options?.icon ?? "warning"];

  return (
    <ConfirmContext.Provider value={open}>
      {children}
      {typeof document !== "undefined" ? createPortal(
        <AnimatePresence>
          {options ? (
            <motion.div
              className="confirm-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => { if (e.target === e.currentTarget) cancel(); }}
            >
              <motion.div
                className="confirm-card"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-dialog-title"
                aria-describedby={options.description ? "confirm-dialog-desc" : undefined}
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.98 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <span className="confirm-icon" aria-hidden="true">
                  <Icon size={24} weight="duotone" />
                </span>
                <h2 id="confirm-dialog-title">{options.title}</h2>
                {options.description ? (
                  <p id="confirm-dialog-desc">{options.description}</p>
                ) : null}
                <div className="confirm-actions">
                  <button
                    ref={cancelRef}
                    type="button"
                    className="btn btn-outline"
                    disabled={busy}
                    onClick={cancel}
                  >
                    {options.cancelLabel ?? "Batal"}
                  </button>
                  <button
                    ref={confirmRef}
                    type="button"
                    className="btn confirm-submit"
                    disabled={busy}
                    aria-busy={busy}
                    onClick={() => void submit()}
                  >
                    {busy ? <span className="confirm-spinner" aria-hidden="true" /> : null}
                    {busy
                      ? (options.loadingLabel ?? "Memproses...")
                      : (options.confirmLabel ?? "Hapus")}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>,
        document.body,
      ) : null}
    </ConfirmContext.Provider>
  );
}
