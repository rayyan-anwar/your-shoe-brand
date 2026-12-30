"use client";

import { useEffect, useRef, useState } from "react";

const THEME_TRANSITION_MS = 3800;

type Theme = "light" | "dark";
type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("dark");
  const buttonRef = useRef<HTMLButtonElement>(null);
  const transitioningRef = useRef(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem("vayro-theme");
    const initial: Theme = stored === "light" || stored === "dark" ? stored : (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    setTheme(initial);
    document.documentElement.dataset.theme = initial;
    document.documentElement.style.colorScheme = initial;
  }, []);

  function toggleTheme() {
    if (transitioningRef.current) return;
    const next: Theme = theme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    const button = buttonRef.current;
    const rect = button?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 80;
    const y = rect ? rect.top + rect.height / 2 : 32;
    const radius = Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) * 1.15);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.style.setProperty("--theme-origin-x", `${x}px`);
    root.style.setProperty("--theme-origin-y", `${y}px`);
    root.style.setProperty("--theme-origin-radius", `${radius}px`);

    const applyTheme = () => {
      root.dataset.theme = next;
      root.style.colorScheme = next;
      try { window.localStorage.setItem("vayro-theme", next); } catch { /* Keep the current session usable when storage is blocked. */ }
      setTheme(next);
    };

    if (reducedMotion) {
      applyTheme();
      return;
    }

    transitioningRef.current = true;
    setIsTransitioning(true);
    const finish = () => {
      transitioningRef.current = false;
      setIsTransitioning(false);
    };
    const viewDocument = document as ViewTransitionDocument;
    if (typeof viewDocument.startViewTransition === "function") {
      try {
        const transition = viewDocument.startViewTransition(applyTheme);
        void transition.finished.catch(() => undefined).finally(finish);
        return;
      } catch {
        // Fall through to the same gentle colour interpolation on older or constrained browsers.
      }
    }
    root.classList.add("theme-colour-flow");
    applyTheme();
    window.setTimeout(() => {
      root.classList.remove("theme-colour-flow");
      finish();
    }, THEME_TRANSITION_MS);
  }

  return (
    <button ref={buttonRef} className="theme-toggle" type="button" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} aria-pressed={theme === "light"} aria-busy={isTransitioning} disabled={isTransitioning}>
      <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
      <span className="theme-toggle-label">{theme === "dark" ? "Light mode" : "Dark mode"}</span>
    </button>
  );
}
