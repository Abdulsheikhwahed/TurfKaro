import { useEffect, useState } from "react";

const readTheme = () =>
  typeof document === "undefined"
    ? "dark"
    : document.documentElement.getAttribute("data-theme") || "dark";

/**
 * Tracks the active daisyUI theme on <html data-theme>.
 *
 * The theme is applied by ThemeSwitcher / ThemeApplier (and the pre-paint
 * script in index.html), so observing the attribute keeps every consumer in
 * sync without threading the value through Redux.
 */
const useActiveTheme = () => {
  const [theme, setTheme] = useState(readTheme);

  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(readTheme()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    setTheme(readTheme());
    return () => observer.disconnect();
  }, []);

  return theme;
};

export default useActiveTheme;
