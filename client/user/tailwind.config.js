import daisyui from "daisyui";
import animations from "@midudev/tailwind-animations";


/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#22c55e",
        "primary-focus": "#16a34a",

        //turfkaro brand colors update
        lime: "#B5F333",
        green: "#003B2E",
        dark: "#002820",

        // Theme-aware colors for the new design (values live in index.css)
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
        display: ["Outfit", "sans-serif"],
        ui: ['"Outfit"', "sans-serif"],
        mono: ['"Source Code Pro"', "monospace"],
      },
      backgroundImage: {
        banner: "url('/r.png')",
      },
    },
  },
  plugins: [daisyui, animations],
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
    logs: true,
  },
};
