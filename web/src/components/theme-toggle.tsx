"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icon";

/**
 * Light / dark switch. Writes `data-theme` on <html> and remembers the choice;
 * the inline script in the root layout applies it before first paint.
 */
export function ThemeToggle({ labels }: { labels: { light: string; dark: string } }) {
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = document.documentElement.dataset.theme as "light" | "dark" | undefined;
    const system = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const initial = stored ?? system;
    document.documentElement.dataset.theme = initial;
    const frame = requestAnimationFrame(() => {
      setMode(initial);
      setMounted(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function toggle() {
    const next = mode === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setMode(next);
    try {
      localStorage.setItem("daedove-theme", next);
    } catch {
      /* private browsing — the toggle still works for this page view */
    }
  }

  if (!mounted) {
    return (
      <button
        type="button"
        disabled
        className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-surface"
        aria-hidden="true"
      >
        <span className="sr-only">{labels.light}</span>
        <Icon name="themeDark" size={18} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={mode === "dark" ? labels.light : labels.dark}
      data-theme={mode}
      className="btn btn-small theme-toggle h-10 w-10 items-center justify-center rounded-md border border-line bg-surface text-ink transition-all duration-300 ease-out hover:border-accent hover:shadow-[0_0_0_2px_var(--tint)]"
    >
      <span className={`theme-toggle-icon sun ${mode === "dark" ? "hidden" : "block"}`}>
        <Icon name="themeLight" size={18} />
      </span>
      <span className={`theme-toggle-icon moon ${mode === "light" ? "hidden" : "block"}`}>
        <Icon name="themeDark" size={18} />
      </span>
    </button>
  );
}
