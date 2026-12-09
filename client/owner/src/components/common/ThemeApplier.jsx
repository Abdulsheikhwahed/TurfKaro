import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setTheme } from "../../redux/slices/themeSlice";
import { THEMES, isDarkTheme } from "../../theme/themes";

// Single source of truth for applying the selected daisyUI theme.
// Mounted once at the app root so every route (guest, owner, admin) and
// every viewport stays in sync, including mobile where the header controls
// used to be hidden.
const ThemeApplier = () => {
  const stored = useSelector((state) => state?.theme?.current || "dark");
  const dispatch = useDispatch();

  // A theme may have been removed since it was persisted; fall back cleanly.
  const theme = THEMES.includes(stored) ? stored : "dark";

  useEffect(() => {
    if (theme !== stored) dispatch(setTheme(theme));
    document.documentElement.setAttribute("data-theme", theme);

    // Keep the browser chrome in step with all remaining themes.
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", isDarkTheme(theme) ? "#0a140f" : "#f6fbf3");
    }
  }, [theme, stored, dispatch]);

  return null;
};

export default ThemeApplier;
