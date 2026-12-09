// Every built-in theme that ships with daisyUI 4.
// Keep this list in sync with the `daisyui.themes` array in tailwind.config.js.
export const THEMES = [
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
];

// Themes whose daisyUI `color-scheme` is dark (used for the logo + toggle icon).
export const DARK_THEMES = new Set([
  "dark",
  "synthwave",
  "halloween",
  "forest",
  "aqua",
  "black",
  "luxury",
  "dracula",
  "business",
  "night",
  "coffee",
  "dim",
  "sunset",
]);

const LABELS = {
  cmyk: "CMYK",
  garden: "Red Oak",
  lofi: "Lo-Fi",
};

export const isDarkTheme = (theme) => DARK_THEMES.has(theme);

export const themeLabel = (theme) =>
  LABELS[theme] || theme.charAt(0).toUpperCase() + theme.slice(1);
