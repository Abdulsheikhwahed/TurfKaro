import { useEffect, useRef } from "react";

/**
 * Interactive gradient backdrop for the sunset theme.
 *
 * Adapted from "Background gradient moves with mouse" by Mark Boots:
 * https://codepen.io/MarkBoots/pen/LYjvEJj
 * MIT licence — reproduced in client/user/THIRD_PARTY_NOTICES.md.
 *
 * The pen writes the pointer offset into two CSS custom properties on the
 * element that owns the gradient. The layer then uses them in the positions
 * of its radial gradients, so the whole stack drifts with the cursor.
 *
 * Unlike the original, the offsets are measured against this layer (the hero)
 * rather than the document body, and the listener lives on `window` so the
 * effect keeps moving while the cursor is over the headline or buttons.
 */
const HeroGradient = ({ className = "" }) => {
  const layerRef = useRef(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return undefined;

    const onPointerMove = (event) => {
      const { clientX: x, clientY: y } = event;
      const { top, left, width, height } = layer.getBoundingClientRect();
      layer.style.setProperty("--posX", x - left - width / 2);
      layer.style.setProperty("--posY", y - top - height / 2);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className={`tk-mouse-gradient ${className}`}
    />
  );
};

export default HeroGradient;
