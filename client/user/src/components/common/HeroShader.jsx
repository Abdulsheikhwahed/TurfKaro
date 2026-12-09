import { useEffect, useRef } from "react";

/**
 * Theme-aware WebGL hero.
 *
 * A domain-warped filament field (complex squaring folded through sine/cos,
 * the same family of trick as Dillon's "Learning webgl" pen) rendered live on
 * the GPU. Instead of fixed colours it paints with the site's own theme:
 * the accent token is resolved from CSS, so every daisyUI theme recolours it.
 *
 * Details:
 *  - Colours re-read when <html data-theme> changes (MutationObserver).
 *  - Draw rate capped, pixel ratio capped, paused while off-screen/hidden.
 *  - prefers-reduced-motion renders one still frame.
 *  - If WebGL or shader compilation fails, the canvas hides itself and the
 *    caller's CSS aurora stays visible as the fallback.
 */

const VERT = `
attribute vec2 aPos;

void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uAccent;
uniform vec3 uLight;

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;

  // Screen -> the pen's coordinate window (based on Dillon's "Learning webgl",
  // codepen.io/Dillo/pen/oNGvvXb). Each pixel keeps its constants x, y while
  // an iterated complex multiply folds the plane into filigree.
  float x = mix(0.88, 2.28, uv.x);
  float y = mix(1.88, 3.42, uv.y);
  float t = uTime * 0.22;

  float x1 = x;
  float y1 = y;
  for (int k = 0; k < 6; k++) {
    float x2 = x1 * x - y1 * y;
    float y2 = x1 * y + y1 * x;
    x1 = sin(x2 + t);
    y1 = cos(y2 + t * 0.42);
  }

  float v = 0.5 + 0.5 * x1;         // 0..1
  float w = 0.5 + 0.5 * y1;         // 0..1
  float ridge = abs(x1) * abs(y1);  // 0..1, brightest on the folds

  // Keep the left side calm so the headline stays readable.
  float side = smoothstep(-0.02, 0.55, uv.x);
  float gain = mix(0.26, 1.0, side);

  float energy = clamp(0.12 + 0.9 * (v * 0.62 + w * 0.38), 0.0, 1.0);
  float shape = smoothstep(0.22, 0.98, energy);
  vec3 col = mix(uDeep, uAccent, shape * 0.82);
  col = mix(col, uLight, pow(ridge, 2.8) * 0.45 * shape);
  col *= gain;
  col *= mix(0.8, 1.02, smoothstep(0.0, 1.0, uv.y));
  col *= 0.92;

  // fine grain against banding
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uTime * 3.0) * 43758.5453);
  col += (n - 0.5) * 0.014;

  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

const MAX_FPS = 30;
const MAX_DPR = 1.5;

const compile = (gl, type, source) => {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(log || "shader compile failed");
  }
  return shader;
};

const buildProgram = (gl) => {
  const program = gl.createProgram();
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(log || "program link failed");
  }
  return program;
};

const HeroShader = ({ className = "", onReady }) => {
  const canvasRef = useRef(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    // StrictMode/dev remounts reuse this element; make sure a previous failed
    // attempt (which hides the canvas) cannot leave it invisible.
    canvas.style.display = "block";

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });

    if (!gl) {
      canvas.dataset.tkShader = "unsupported";
      return undefined;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let program;
    try {
      program = buildProgram(gl);
    } catch (error) {
      console.warn("[HeroShader] WebGL setup failed:", error.message);
      canvas.dataset.tkShader = "error";
      canvas.style.display = "none";
      return undefined;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const u = {
      res: gl.getUniformLocation(program, "uRes"),
      time: gl.getUniformLocation(program, "uTime"),
      deep: gl.getUniformLocation(program, "uDeep"),
      accent: gl.getUniformLocation(program, "uAccent"),
      light: gl.getUniformLocation(program, "uLight"),
    };

    // Hidden probe + 1x1 canvas turn the theme's CSS colour (hex or oklch)
    // into concrete RGB values the shader can use.
    const probe = document.createElement("span");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText =
      "position:absolute;left:-9999px;top:-9999px;width:0;height:0;visibility:hidden;pointer-events:none;";
    document.body.appendChild(probe);

    const swatch = document.createElement("canvas");
    swatch.width = swatch.height = 1;
    const swatchCtx = swatch.getContext("2d", { willReadFrequently: true });

    const readAccent = () => {
      probe.style.backgroundColor = "var(--tk-accent)";
      const css = getComputedStyle(probe).backgroundColor || "#a3e635";
      swatchCtx.clearRect(0, 0, 1, 1);
      swatchCtx.fillStyle = "#000000";
      swatchCtx.fillStyle = css;
      swatchCtx.fillRect(0, 0, 1, 1);
      const [r, g, b] = swatchCtx.getImageData(0, 0, 1, 1).data;
      return [r / 255, g / 255, b / 255];
    };

    let clampedTime = 0; // seconds, only advances while running
    let running = false;
    let inView = true;
    let rafId = 0;
    let lastStamp = 0;
    let started = false;

    const draw = () => {
      gl.uniform1f(u.time, clampedTime);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const resize = () => {
      const width = canvas.clientWidth || 1;
      const height = canvas.clientHeight || 1;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const pixelWidth = Math.max(1, Math.round(width * dpr));
      const pixelHeight = Math.max(1, Math.round(height * dpr));

      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
        gl.viewport(0, 0, pixelWidth, pixelHeight);
      }
      gl.uniform2f(u.res, pixelWidth, pixelHeight);
    };

    const applyTheme = () => {
      const [r, g, b] = readAccent();
      // Deep backdrop: near-black with just a trace of the accent hue.
      gl.uniform3f(u.deep, r * 0.06 + 0.016, g * 0.06 + 0.024, b * 0.06 + 0.038);
      gl.uniform3f(u.accent, r, g, b);
      // Highlights cool towards white so the filaments glow instead of clipping.
      gl.uniform3f(
        u.light,
        r + (0.86 - r) * 0.62,
        g + (0.95 - g) * 0.62,
        b + (1.0 - b) * 0.62,
      );
      if (!running) draw();
    };

    const frame = (stamp) => {
      rafId = requestAnimationFrame(frame);
      if (stamp - lastStamp < 1000 / MAX_FPS) return;
      const delta = lastStamp ? (stamp - lastStamp) / 1000 : 1 / MAX_FPS;
      lastStamp = stamp;
      clampedTime += Math.min(delta, 0.1);
      draw();
    };

    const startLoop = () => {
      if (reduceMotion || running) return;
      running = true;
      lastStamp = 0;
      rafId = requestAnimationFrame(frame);
    };

    const stopLoop = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      running = false;
      lastStamp = 0;
    };

    const sync = () => {
      if (inView && !document.hidden) startLoop();
      else stopLoop();
    };

    // First paint happens before we tell the caller to drop the fallback.
    resize();
    applyTheme();
    draw();
    canvas.dataset.tkShader = reduceMotion ? "static" : "running";
    if (!started) {
      started = true;
      onReadyRef.current?.();
    }

    const themeObserver = new MutationObserver(applyTheme);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resize();
        if (!running) draw();
      }, 120);
    };

    let resizeObserver;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(onResize);
      resizeObserver.observe(canvas);
    }

    let intersectionObserver;
    if (typeof IntersectionObserver !== "undefined") {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          inView = entries[0]?.isIntersecting ?? true;
          sync();
        },
        { threshold: 0 },
      );
      intersectionObserver.observe(canvas);
    }

    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      stopLoop();
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", sync);
      themeObserver.disconnect();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      probe.remove();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      // Do not call WEBGL_lose_context here: React StrictMode remounts the
      // effect against the same canvas, and a lost context cannot be reused.
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{ display: "block" }}
    />
  );
};

export default HeroShader;
