import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Mail, Phone } from "lucide-react";
import Avatar from "./Avatar";

const CARD_WIDTH = 288;
const CARD_HEIGHT = 176;

// Hover/focus/tap card showing a player's name, phone and email. Rendered in a
// portal with fixed positioning so the scrolling bookings table never clips it.
const IdentityHoverCard = ({
  name,
  phone,
  email,
  avatar,
  subtitle,
  children,
  className = "",
}) => {
  const triggerRef = useRef(null);
  const cardRef = useRef(null);
  const hideTimer = useRef(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ left: 0, top: 0 });

  const place = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    let left = rect.left + rect.width / 2 - CARD_WIDTH / 2;
    left = Math.max(12, Math.min(left, window.innerWidth - CARD_WIDTH - 12));
    let top = rect.bottom + 10;
    if (top + CARD_HEIGHT > window.innerHeight - 12) {
      top = Math.max(12, rect.top - CARD_HEIGHT - 10);
    }
    setCoords({ left, top });
  }, []);

  const cancelHide = () => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  };

  const show = () => {
    cancelHide();
    place();
    setOpen(true);
  };

  const scheduleHide = () => {
    cancelHide();
    hideTimer.current = setTimeout(() => setOpen(false), 140);
  };

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    []
  );

  useEffect(() => {
    if (!open) return undefined;
    const onScroll = () => setOpen(false);
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onDown = (e) => {
      if (triggerRef.current?.contains(e.target)) return;
      if (cardRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  const handleClick = (e) => {
    if (e.target.closest("a,button")) return;
    if (window.matchMedia?.("(hover: hover)").matches) return;
    if (open) setOpen(false);
    else show();
  };

  const handleBlur = (e) => {
    if (!cardRef.current?.contains(e.relatedTarget)) scheduleHide();
  };

  return (
    <>
      <span
        ref={triggerRef}
        tabIndex={0}
        role="button"
        aria-haspopup="true"
        aria-expanded={open}
        onMouseEnter={show}
        onMouseLeave={scheduleHide}
        onFocus={show}
        onBlur={handleBlur}
        onClick={handleClick}
        className={`inline-flex cursor-pointer items-center gap-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}
      >
        {children}
      </span>

      {open &&
        createPortal(
          <div
            ref={cardRef}
            role="tooltip"
            onMouseEnter={cancelHide}
            onMouseLeave={scheduleHide}
            style={{
              position: "fixed",
              left: coords.left,
              top: coords.top,
              width: CARD_WIDTH,
            }}
            className="z-[200] rounded-md border border-base-content/10 bg-base-100 p-4 text-base-content shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <Avatar
                src={avatar}
                name={name}
                className="h-11 w-11 ring-2 ring-primary"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {name || "Unknown player"}
                </p>
                {subtitle && (
                  <p className="truncate text-xs text-base-content/60">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-3 space-y-2 border-t border-base-content/10 pt-3 text-sm">
              <div className="flex items-start gap-2">
                <Phone size={15} className="mt-0.5 shrink-0 text-primary" />
                {phone ? (
                  <a
                    href={`tel:${phone}`}
                    className="break-all font-medium hover:text-primary hover:underline"
                  >
                    {phone}
                  </a>
                ) : (
                  <span className="text-base-content/50">
                    Phone not provided
                  </span>
                )}
              </div>
              <div className="flex items-start gap-2">
                <Mail size={15} className="mt-0.5 shrink-0 text-primary" />
                {email ? (
                  <a
                    href={`mailto:${email}`}
                    className="break-all font-medium hover:text-primary hover:underline"
                  >
                    {email}
                  </a>
                ) : (
                  <span className="text-base-content/50">
                    Email not provided
                  </span>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default IdentityHoverCard;
