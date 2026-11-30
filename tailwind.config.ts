// FILE: tailwind.config.ts - TAILWIND THEME CONFIG (colours as CSS variables, class-based dark
// mode, content globs)
// KEYWORDS: darkMode: 'class' (dark styles apply when <html> has the `dark` class), `content` globs
// (which files Tailwind scans for class names), semantic colour tokens mapped to CSS variables
// (shadcn/ui convention), `satisfies Config` (type-check without widening).
// NOTE: Tailwind v4 is also configured through CSS (@theme / @import 'tailwindcss' in globals.css)
// and the PostCSS plugin; this file is the v3-style config kept alongside.
// Type-only import of Tailwind's config type.
import type { Config } from "tailwindcss";

// Default export = the config object. `satisfies Config` checks it against the type but keeps the
// precise literal type.
export default {
  // Dark mode is toggled by a CLASS on an ancestor (the root layout puts class='dark' on <html>).
  darkMode: "class",
  // `content`: the files Tailwind scans for class names; anything not found there is not generated
  // (tree-shaken CSS).
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  // `theme.extend` ADDS to Tailwind's defaults rather than replacing them.
  theme: {
    extend: {
      // Semantic colour tokens (background, foreground, primary, ...) resolve to
      // `hsl(var(--token))`: the actual colours are defined once as CSS variables in globals.css,
      // so a theme change is a CSS change, not a rebuild.
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        // Each palette entry has a DEFAULT (background) and a `foreground` (text colour that is
        // readable on it).
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      // Radius scale derived from one CSS variable (--radius): lg = full, md = -2px, sm = -4px, so
      // changing one variable rescales every rounded corner.
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  // No Tailwind plugins used.
  plugins: [],
} satisfies Config;
