"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export const THEME_KEY = "mediconnect-docs-theme";

/**
 * Dark-mode switch for the navbar: on = dark, off = light. It writes `data-theme` on <html>, which every
 * colour token in globals.css reads, and remembers the choice in this browser. Until the person picks one,
 * the theme follows the system (the inline script in app/layout.tsx applies it before the first paint).
 */
export function ThemeSwitch() {
  const [dark, setDark] = useState(true);
  useEffect(() => setDark(document.documentElement.dataset.theme !== "light"), []);
  const toggle = () => {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch { /* storage blocked: lasts until reload */ }
    setDark(!dark);
  };
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      onClick={toggle}
      className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-overlay/[0.08] text-ink-muted transition-colors hover:bg-overlay/[0.14] hover:text-ink active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#306fdb]"
    >
      <Sun className={`absolute h-4 w-4 transition-all duration-300 ${dark ? "-rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"}`} />
      <Moon className={`absolute h-4 w-4 transition-all duration-300 ${dark ? "rotate-0 scale-100 opacity-100" : "rotate-90 scale-0 opacity-0"}`} />
    </button>
  );
}
