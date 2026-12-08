import daisyui from "daisyui";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Theme-aware TurfKaro palette (values live in index.css).
        // Primary / secondary / accent / base now come from daisyUI so that
        // every utility follows the selected theme.
        tk: {
          bg: "var(--tk-bg)",
          text: "var(--tk-text)",
          muted: "var(--tk-muted)",
          surface: "var(--tk-surface)",
          "surface-2": "var(--tk-surface-2)",
          border: "var(--tk-border)",
          accent: "var(--tk-accent)",
          "on-accent": "var(--tk-on-accent)",
        },
      },
      fontFamily: {
        sans: ["Space Grotesk", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Space Grotesk", "ui-sans-serif", "system-ui", "sans-serif"],
        ui: ["Space Grotesk", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      backgroundImage: {
        banner: "url('/r.png')",
      },
    },
  },
  plugins: [daisyui],
  daisyui: {
    // All built-in daisyUI 4 themes. Keep in sync with src/theme/themes.js
    themes: [
      "light",
      "dark",
      "cupcake",
      "bumblebee",
      "emerald",
      "corporate",
      "synthwave",
      "retro",
      "cyberpunk",
      "valentine",
      "halloween",
      "garden",
      "forest",
      "aqua",
      "lofi",
      "pastel",
      "fantasy",
      "wireframe",
      "black",
      "luxury",
      "dracula",
      "cmyk",
      "autumn",
      "business",
      "acid",
      "lemonade",
      "night",
      "coffee",
      "winter",
      "dim",
      "nord",
      "sunset",
    ],
    darkTheme: "dark",
    base: true,
    styled: true,
    utils: true,
    rtl: false,
    prefix: "",
    logs: false,
  },
};
