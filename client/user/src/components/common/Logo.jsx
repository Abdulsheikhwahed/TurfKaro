import { useEffect, useState } from "react";

const readIsDark = () =>
  document.documentElement.getAttribute("data-theme") === "dark";

// Watches the theme set by ThemeSwitcher
export const useIsDarkMode = () => {
  const [isDark, setIsDark] = useState(readIsDark);

  useEffect(() => {
    const observer = new MutationObserver(() => setIsDark(readIsDark()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  return isDark;
};

const Logo = ({ className = "h-10 w-auto object-contain" }) => {
  const isDark = useIsDarkMode();
  return (
    <img
      src={isDark ? "/TurfKaro-logo-dark-bg.png" : "/TurfKaro-logo.png"}
      alt="TurfKaro"
      className={className}
    />
  );
};

export default Logo;
