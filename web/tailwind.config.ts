import type { Config } from "tailwindcss";

/**
 * Mirrors `src/design/tokens.ts`. Tailwind only carries the primitives that
 * need to be reachable from a className; anything theme-aware lives in
 * globals.css as a CSS custom property so `prefers-color-scheme` can flip it.
 */
export default {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "var(--canvas)",
        surface: "var(--surface)",
        sunk: "var(--sunk)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        faint: "var(--faint)",
        line: "var(--line)",
        border: "var(--border)",
        accent: "var(--accent)",
        "accent-strong": "var(--accent-strong)",
        tint: "var(--tint)",
        "on-accent": "var(--on-accent)",
        success: "var(--success)",
        danger: "var(--danger)",
        info: "var(--info)",
      },
      fontFamily: {
        display: [
          "var(--font-excon)",
          "var(--font-outfit)",
          "Pretendard Variable",
          "system-ui",
          "sans-serif",
        ],
        sans: [
          "var(--font-outfit)",
          "Pretendard Variable",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        mono: ["var(--font-commit-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        sm: "4px",
        md: "6px",
        lg: "10px",
        pill: "999px",
      },
      spacing: {
        xxs: "2px",
        xs: "4px",
        sm: "6px",
        md: "8px",
        lg: "12px",
        xl: "16px",
        gutter: "20px",
        xxl: "24px",
        xxxl: "32px",
        huge: "40px",
        giant: "56px",
      },
    },
  },
  plugins: [],
} satisfies Config;
