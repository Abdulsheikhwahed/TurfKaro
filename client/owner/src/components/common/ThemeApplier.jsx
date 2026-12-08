import { useEffect } from "react";
import { useSelector } from "react-redux";
import { isDarkTheme } from "../../theme/themes";

// Single source of truth for applying the selected daisyUI theme.
// Mounted once at the app root so every route (guest, owner, admin) and
// every viewport stays in sync, including mobile where the header controls
// used to be hidden.
const ThemeApplier = () => {
  const theme = useSelector((state) => state?.theme?.current || "dark");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);

    // Keep the browser chrome in step with all 32 themes, not just light/dark.
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", isDarkTheme(theme) ? "#0a140f" : "#f6fbf3");
    }
  }, [theme]);

  return null;
};

export default ThemeApplier;
