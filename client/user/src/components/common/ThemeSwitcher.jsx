import { useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Moon, Sun } from "lucide-react";
import { setTheme } from "../../redux/slices/themeSlice";
import { THEMES, isDarkTheme } from "../../theme/themes";

const ThemeSwitcher = () => {
  const stored = useSelector((state) => state.theme.current);
  const dispatch = useDispatch();

  // A theme may have been removed since it was persisted; fall back cleanly.
  const theme = THEMES.includes(stored) ? stored : "light";
  const isDark = isDarkTheme(theme);

  useEffect(() => {
    if (theme !== stored) dispatch(setTheme(theme));
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme, stored, dispatch]);

  const toggleTheme = () => {
    dispatch(setTheme(isDark ? "light" : "dark"));
  };

  return (
    <button
      type="button"
      className="btn btn-ghost btn-circle h-9 min-h-0 w-9 p-0"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
    >
      {isDark ? <Sun /> : <Moon />}
    </button>
  );
};

export default ThemeSwitcher;
