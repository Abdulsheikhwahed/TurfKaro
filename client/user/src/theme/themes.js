// Built-in daisyUI 4 themes enabled for TurfKaro.
// Keep this list in sync with the `daisyui.themes` array in tailwind.config.js
// and with the pre-paint allow-list in index.html.
export const THEMES = [
  "light",
  "dark",
  "bumblebee",
  "synthwave",
  "retro",
  "cyberpunk",
  "valentine",
  "halloween",
  "garden",
  "aqua",
  "lofi",
  "fantasy",
  "wireframe",
  "black",
  "luxury",
  "autumn",
  "acid",
  "lemonade",
  "night",
  "coffee",
  "winter",
  "dim",
  "sunset",
];

// Themes whose daisyUI `color-scheme` is dark (used for the logo + toggle icon).
export const DARK_THEMES = new Set([
  "dark",
  "synthwave",
  "halloween",
  "aqua",
  "black",
  "luxury",
  "night",
  "coffee",
  "dim",
  "sunset",
]);

const LABELS = {
  garden: "Red Oak",
  lofi: "Lo-Fi",
};

export const isDarkTheme = (theme) => DARK_THEMES.has(theme);

export const themeLabel = (theme) =>
  LABELS[theme] || theme.charAt(0).toUpperCase() + theme.slice(1);
