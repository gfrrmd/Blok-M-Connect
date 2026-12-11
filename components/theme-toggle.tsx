"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "@phosphor-icons/react";

type Theme = "light" | "dark";

/** Pengaturan tema di profil sendiri. Pilihan tersimpan, default ikut sistem. */
export function ThemeSetting() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  const choose = (next: Theme) => {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("bmc-theme", next); } catch { /* abaikan */ }
  };

  return (
    <div className="theme-setting">
      <span className="theme-setting-label" id="theme-setting-label">Tema</span>
      <div className="theme-segmented" role="group" aria-labelledby="theme-setting-label">
        <button
          type="button"
          className={theme === "light" ? "theme-option active" : "theme-option"}
          onClick={() => choose("light")}
          aria-pressed={theme === "light"}
        >
          <Sun size={18} weight={theme === "light" ? "fill" : "regular"} aria-hidden="true" />
          Terang
        </button>
        <button
          type="button"
          className={theme === "dark" ? "theme-option active" : "theme-option"}
          onClick={() => choose("dark")}
          aria-pressed={theme === "dark"}
        >
          <Moon size={18} weight={theme === "dark" ? "fill" : "regular"} aria-hidden="true" />
          Gelap
        </button>
      </div>
    </div>
  );
}
