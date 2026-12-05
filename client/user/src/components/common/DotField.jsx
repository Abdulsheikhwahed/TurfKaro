import { useEffect, useRef } from "react";

/**
 * Full-viewport dotted background that reacts to the pointer.
 *
 * The static grid is rendered once to an offscreen canvas (cheap to blit).
 * Every frame we only redraw the handful of dots near the cursor: they swell
 * and pick up the theme accent, then ease back down as the pointer moves on.
 * Both the cursor position and each dot's size are eased, so the motion feels
 * fluid rather than snapping.
 */

const SPACING = 26; // grid gap in CSS px
const BASE_RADIUS = 1.15; // resting dot radius
const MAX_RADIUS = 3.6; // radius at the cursor
const INFLUENCE = 200; // px radius of the cursor's pull
const BASE_ALPHA = 0.16; // resting dot opacity
const MAX_ALPHA = 0.9; // opacity at the cursor
const POSITION_EASE_MS = 90; // lower = snappier trail
const SWELL_EASE_MS = 70; // lower = snappier size change

const DotField = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Hidden probe used to turn the current theme's CSS variables into
    // concrete colours the canvas can paint with.
    const probe = document.createElement("span");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText =
      "position:absolute;left:-9999px;top:-9999px;width:0;height:0;visibility:hidden;pointer-events:none;";
    document.body.appendChild(probe);

    let dotColor = "#0f172a";
    let accentColor = "#15803d";

    const resolveColors = () => {
      probe.style.color = "var(--tk-text)";
      probe.style.backgroundColor = "var(--tk-accent)";
      const cs = getComputedStyle(probe);
      dotColor = cs.color || dotColor;
      accentColor = cs.backgroundColor || accentColor;
    };

    // Offscreen layer holding the resting dot grid.
    const base = document.createElement("canvas");
    const baseCtx = base.getContext("2d");

    let width = 0;
    let height = 0;
    let dpr = 1;
    let dots = [];

    let rafId = 0;
    let running = false;
    let last = performance.now();

    const pointer = { x: 0, y: 0 };
    const eased = { x: 0, y: 0 };
    let pointerActive = false;

    const influence = (dist) => {
      if (dist >= INFLUENCE) return 0;
      let f = 1 - dist / INFLUENCE;
      return f * f * (3 - 2 * f); // smoothstep
    };

    const blitBase = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(base, 0, 0, width, height);
    };

    const drawBase = () => {
      baseCtx.clearRect(0, 0, width, height);
      baseCtx.fillStyle = dotColor;
      baseCtx.globalAlpha = BASE_ALPHA;
      for (let n = 0; n < dots.length; n++) {
        const d = dots[n];
        baseCtx.beginPath();
        baseCtx.arc(d.x, d.y, BASE_RADIUS, 0, Math.PI * 2);
        baseCtx.fill();
      }
      baseCtx.globalAlpha = 1;
    };

    // Returns true while more frames are needed (pointer active or dots settling).
    const paint = (now) => {
      const dt = Math.min(now - last, 48);
      last = now;
      const posK = 1 - Math.exp(-dt / POSITION_EASE_MS);
      const swellK = 1 - Math.exp(-dt / SWELL_EASE_MS);

      if (pointerActive) {
        eased.x += (pointer.x - eased.x) * posK;
        eased.y += (pointer.y - eased.y) * posK;
      }

      blitBase();

      const R2 = INFLUENCE * INFLUENCE;
      let anySwell = false;

      for (let n = 0; n < dots.length; n++) {
        const d = dots[n];
        let target = 0;
        if (pointerActive) {
          const dx = d.x - eased.x;
          const dy = d.y - eased.y;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < R2) target = influence(Math.sqrt(dist2));
        }
        d.t += (target - d.t) * swellK;

        if (d.t > 0.015) {
          anySwell = true;
          const r = BASE_RADIUS + (MAX_RADIUS - BASE_RADIUS) * d.t;
          ctx.globalAlpha = MAX_ALPHA * d.t;
          ctx.fillStyle = accentColor;
          ctx.beginPath();
          ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      return pointerActive || anySwell;
    };

    const frame = (now) => {
      if (paint(now)) {
        rafId = requestAnimationFrame(frame);
      } else {
        running = false;
        rafId = 0;
      }
    };

    const start = () => {
      if (reduceMotion) {
        blitBase();
        return;
      }
      if (running) return;
      running = true;
      last = performance.now();
      rafId = requestAnimationFrame(frame);
    };

    const stop = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      running = false;
    };

    const build = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      base.width = canvas.width;
      base.height = canvas.height;
      baseCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cols = Math.ceil(width / SPACING) + 1;
      const rows = Math.ceil(height / SPACING) + 1;
      // Centre the grid so it looks balanced on any viewport.
      const offsetX = (width - (cols - 1) * SPACING) / 2;
      const offsetY = (height - (rows - 1) * SPACING) / 2;

      dots = [];
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          dots.push({ x: offsetX + i * SPACING, y: offsetY + j * SPACING, t: 0 });
        }
      }

      resolveColors();
      drawBase();
      blitBase();
    };

    const onPointerMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointerActive = true;
      start();
    };

    const onPointerLeave = () => {
      pointerActive = false;
      // keep the loop alive so dots can ease back down
      start();
    };

    const onTouchMove = (e) => {
      const t = e.touches && e.touches[0];
      if (!t) return;
      pointer.x = t.clientX;
      pointer.y = t.clientY;
      pointerActive = true;
      start();
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        build();
        start();
      }, 120);
    };

    // Re-read colours when the theme changes (also redraw the resting grid).
    const observer = new MutationObserver(() => {
      resolveColors();
      drawBase();
      if (!running) blitBase();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    build();
    start();

    return () => {
      stop();
      window.clearTimeout(resizeTimer);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      probe.remove();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
      style={{ backgroundColor: "var(--tk-bg)" }}
    />
  );
};

export default DotField;
