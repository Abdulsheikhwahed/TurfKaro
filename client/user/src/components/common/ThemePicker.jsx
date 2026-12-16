import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useSelector, useDispatch } from "react-redux";
import { Check, Palette } from "lucide-react";
import { setTheme } from "../../redux/slices/themeSlice";
import { THEMES, themeLabel } from "../../theme/themes";

// Small palette button that opens a theme grid. Lives next to ThemeSwitcher.
const ThemePicker = () => {
  const theme = useSelector((state) => state.theme.current);
  const dispatch = useDispatch();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const choose = (name) => {
    dispatch(setTheme(name));
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        className="btn btn-ghost btn-circle h-9 min-h-0 w-9 p-0"
        onClick={() => setOpen((v) => !v)}
        aria-label="Choose a theme"
        aria-haspopup="menu"
        aria-expanded={open}
        title="Choose a theme"
      >
        <Palette />
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[90]"
            onClick={() => setOpen(false)}
          >
            <div
              role="menu"
              aria-label="Themes"
              onClick={(e) => e.stopPropagation()}
              className="absolute left-1/2 top-20 flex max-h-[min(75vh,34rem)] w-[min(22rem,calc(100vw-1.5rem))] -translate-x-1/2 flex-col overflow-hidden rounded-2xl border border-tk-border bg-tk-surface p-2 shadow-2xl"
            >
              <div className="flex items-center justify-between px-2 pb-1 pt-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-tk-muted">
                  Theme
                </p>
                <p className="text-xs text-tk-muted">{THEMES.length} options</p>
              </div>

              <div className="grid min-h-0 grid-cols-2 gap-1 overflow-y-auto">
                {THEMES.map((name) => {
                  const active = theme === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      data-theme={name}
                      onClick={() => choose(name)}
                      className="flex items-center gap-2 rounded-xl border p-1.5 text-left transition hover:brightness-105"
                      style={{
                        backgroundColor: "oklch(var(--b1))",
                        borderColor: active
                          ? "oklch(var(--p))"
                          : "oklch(var(--bc) / 0.15)",
                        color: "oklch(var(--bc))",
                      }}
                    >
                      <span
                        className="flex h-7 w-10 shrink-0 items-center justify-center gap-0.5 rounded-lg"
                        style={{ backgroundColor: "oklch(var(--b2))" }}
                      >
                        {["--p", "--s", "--a"].map((v) => (
                          <span
                            key={v}
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: `oklch(var(${v}))` }}
                          />
                        ))}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-xs font-semibold">
                        {themeLabel(name)}
                      </span>
                      {active && (
                        <Check
                          size={14}
                          className="shrink-0"
                          style={{ color: "oklch(var(--p))" }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default ThemePicker;
