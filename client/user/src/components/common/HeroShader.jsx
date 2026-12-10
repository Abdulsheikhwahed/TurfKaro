import { useEffect, useRef } from "react";

/**
 * Theme-aware WebGL hero.
 *
 * Five fragment programs, picked by the active daisyUI theme:
 *
 *  - default: a domain-warped filament field (complex squaring folded through
 *    sine/cos, inspired by Dillon's "Learning webgl" pen). It paints with the
 *    theme's own accent token, so every theme recolours it.
 *
 *  - cyberpunk: the neon waterfall from "#curiouslyminded 1" by Eliza SJ &
 *    ilithya (MIT, see THIRD_PARTY_NOTICES.md), kept close to the original.
 *
 *  - lofi: the sepia coffee swirls from "Maybe Coffee" by Matthias Hurrle
 *    (MIT, see THIRD_PARTY_NOTICES.md), ported from WebGL2.
 *
 *  - garden ("Red Oak"): the wood grain from "Red Oak" by Darryl Huffman
 *    (MIT, see THIRD_PARTY_NOTICES.md), painted in the theme accent.
 *
 *  - synthwave: the "tri noise soup" distortion field by Liam Egan
 *    (MIT, see THIRD_PARTY_NOTICES.md), kept faithful to the pen.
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

const FRAG_FILIGREE = `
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

/*
 * Cyberpunk hero.
 *
 * Adapted from "#curiouslyminded — 1_LiveShaderCodingSession" by Eliza SJ
 * (elizasj.com) and ilithya (ilithya.rocks), from CodePen:
 * https://codepen.io/ilithya/pen/KKgazXp
 *
 * Copyright (c) 2026 ilithya — MIT Licence, reproduced in full in
 * client/user/THIRD_PARTY_NOTICES.md. Uniform names shortened (uRes/uTime) to
 * match this component; the maths and palette are otherwise unchanged.
 */
const FRAG_CYBERPUNK = `
precision highp float;

#define PI 3.14159265359

uniform vec2 uRes;
uniform float uTime;

// Palette function by Inigo Quilez - iquilezles.org
vec3 palette(float t, vec3 brightness, vec3 contrast, vec3 osc, vec3 phase) {
  return brightness + contrast * cos(6.28318 * (osc * t + phase));
}

float circleDF(vec2 uv) {
  vec2 centerPt = vec2(0.5) - uv;
  return length(centerPt);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - uRes * 0.5) / uRes.yy + 0.5;

  vec3 color = vec3(0.0);
  vec3 yellow = vec3(1.0, 1.0, 0.0);
  vec3 pink = vec3(1.0, 0.41, 0.78);

  float amount = 12.0;
  float slantR = uv.x + uv.y;
  float slantL = uv.x - uv.y;

  float tau = PI * 2.0; // One turn
  tau += sin(uTime) * 2.0;

  slantR += tau * 0.05;

  float wave = sin(slantR * tau) * cos(slantL * tau);
  float waves2 = sin(slantR / tau) * PI + cos(slantL * tau) + cos(slantR * tau) * sin(slantL / tau) * PI;

  vec3 grid = vec3(
    fract(slantR * amount) + wave *
    fract(slantL * amount)
  );

  vec3 gradient = mix(pink, yellow, grid);
  color += gradient;

  float circle = smoothstep(
    0.025,
    0.1,
    circleDF(fract(uv * amount * 0.75 + waves2))
  );

  vec3 dots = vec3(circle);
  color /= max(dots, vec3(0.001));

  vec3 cPalette = palette(
    0.5,
    color + vec3(0.0, 0.05, 0.5) * sin(slantL + uTime) * 0.5, // brightness
    vec3(0.0), // contrast
    vec3(0.5), // osc
    vec3(0.5, 0.5, 1.0) // phase
  );

  gl_FragColor = vec4(cPalette, 1.0);
}
`;

/*
 * Lo-fi hero.
 *
 * Adapted from "Maybe Coffee" by Matthias Hurrle (@atzedent):
 * https://codepen.io/atzedent/pen/vYrbzXL
 * MIT licence — reproduced in client/user/THIRD_PARTY_NOTICES.md.
 * Ported from GLSL ES 3.00 to ES 1.00 (WebGL1): gl_FragColor instead of a
 * declared output, short uniform names, and an int loop counter. Maths and
 * the sepia palette are unchanged.
 */
const FRAG_LOFI = `
precision highp float;

uniform vec2 uRes;
uniform float uTime;

#define T 0.112358 + uTime

float rnd(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 f = fract(p);
  vec2 i = floor(p);
  float a = rnd(i);
  float b = rnd(i + vec2(1.0, 0.0));
  float c = rnd(i + vec2(0.0, 1.0));
  float d = rnd(i + vec2(1.0, 1.0));

  vec2 u = f * f * (3.0 - 2.0 * f);

  return mix(a, b, u.x) +
    (c - a) * u.y * (1.0 - u.x) +
    (d - b) * u.y * u.x;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes.xy) / min(uRes.x, uRes.y);

  float t = T * 0.1;
  vec3 col = vec3(0.0);
  vec2 p = vec2(0.0);
  p.x = noise(uv + vec2(0.0, 1.0));
  p.y = noise(uv + vec2(1.0, 0.0));

  p = 8.0 * (
    vec2(sin(t), -cos(t)) * 0.15 - p
  );

  float s = 0.35;

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    p.x += s * sin(2.0 * t - fi * 1.5 * p.y) + t;
    p.y += s * cos(2.0 * t + fi * 1.5 * p.x) - t;
  }

  col += sin(t + p.x + p.y);
  col = pow(smoothstep(vec3(0.0), vec3(1.0), col), vec3(0.4));
  col = mix(vec3(0.7, 0.6, 0.4) * col, col, col);

  float stp = 2.0;
  float prog = T * 0.2;
  float anim = floor(mod(prog - 0.5, stp));

  if (anim == 0.0) {
    prog -= length(uv) * 0.2;
  } else {
    prog -= min(abs(uv.x), abs(uv.y)) * 0.2;
  }

  float scene = floor(mod(prog, stp));
  if (scene == 0.0) {
    col = 1.0 - col;
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

/*
 * Red Oak hero (the `garden` theme, shown in the picker as "Red Oak").
 *
 * Adapted from "Red Oak" by Darryl Huffman:
 * https://codepen.io/darrylhuffman/pen/OjjPBN
 * MIT licence — reproduced in client/user/THIRD_PARTY_NOTICES.md.
 * The wood grain maths is unchanged; the fixed red base is replaced by the
 * theme accent (uAccent), and u_time follows the original 0.1x clock.
 */
const FRAG_RED_OAK = `
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform vec3 uAccent;

float random(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

// Value noise by Inigo Quilez - iq/2013
// https://www.shadertoy.com/view/lsf3WH
float noise(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(random(i + vec2(0.0, 0.0)), random(i + vec2(1.0, 0.0)), u.x),
    mix(random(i + vec2(0.0, 1.0)), random(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

mat2 rotate2d(float angle) {
  return mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
}

float lines(vec2 pos, float b) {
  float scale = 15.0;
  pos *= scale;
  return smoothstep(0.0, 0.5 + b * 0.5, abs((sin(pos.x * 6.5) + b * 2.0)) * 0.5);
}

void main() {
  vec2 st = gl_FragCoord.xy / uRes.xy;
  st.y *= uRes.y / uRes.x;

  vec2 pos = st.yx * vec2(2.25, 3.75);

  float pattern = pos.x;

  // Original runs its clock at 0.1 units per second.
  float t = uTime * 0.1;
  pos = rotate2d(noise(pos + (t / 10.0))) * pos + (t / 2.0);

  pattern = lines(pos, 0.5);

  if (pattern >= 0.5) {
    pattern = pattern + 0.5;
  }

  gl_FragColor = vec4(uAccent - pattern, 1.0);
}
`;

/*
 * Synthwave hero.
 *
 * Adapted from "GLSL: Tri Noise Soup" by Liam Egan:
 * https://codepen.io/shubniggurath/pen/gvvVvY
 * MIT licence — reproduced in client/user/THIRD_PARTY_NOTICES.md.
 *
 * Layered "tri-noise" (overlapping triangle waves) folded through a
 * distortion matrix. Triangle-noise idea: Nimitz (Stormoid); full
 * implementation: Gary "Shane" Warne. Thanks also to Inigo Quilez and
 * Patricio Gonzalez Vivo. Maths unchanged; the local named `colour` in the
 * original was renamed to avoid shadowing its own function, and the clock is
 * matched to the pen (0.05 per frame at 60fps, scaled by 0.1).
 */
const FRAG_SYNTHWAVE = `
precision highp float;

uniform vec2 uRes;
uniform float uTime;

const mat2 m2 = mat2(0.75, 1.2990381, -1.2990381, 0.75);

float triSmooth(float x) {
  return 0.25 + 0.25 * cos(x * 6.2831853);
}

float triSmoothNoise2D(vec2 p, float seed) {
  float t = seed * 0.3333;
  float t1 = seed * 0.15;

  float n = triSmooth(p.x + triSmooth(p.y * 0.5 + t))
          + triSmooth(p.y + triSmooth(p.x * 0.5 - t1));
  p *= m2;
  n += (triSmooth(p.x + triSmooth(p.y * 0.5 + t))
      + triSmooth(p.y + triSmooth(p.x * 0.5 - t1))) * 0.7071;
  p *= m2;
  n += (triSmooth(p.x + triSmooth(p.y * 0.5 + t))
      + triSmooth(p.y + triSmooth(p.x * 0.5 - t1))) * 0.5;

  return n / 2.2071 * 0.5 + 0.5;
}

float pattern(vec2 uv, float seed, float t, inout vec2 q, inout vec2 r) {
  q = vec2(
    triSmoothNoise2D(uv + vec2(0.0, 0.0), seed),
    triSmoothNoise2D(uv + vec2(5.2, 1.3), seed)
  );

  r = vec2(
    triSmoothNoise2D(uv + 4.0 * q + vec2(1.7 - t / 2.0, 9.2), seed),
    triSmoothNoise2D(uv + 4.0 * q + vec2(8.3 - t / 2.0, 2.8), seed)
  );

  vec2 s = vec2(
    triSmoothNoise2D(uv + 5.0 * r + vec2(21.7 - t / 2.0, 90.2), seed),
    triSmoothNoise2D(uv + 5.0 * r + vec2(80.3 - t / 2.0, 20.8), seed)
  );

  return triSmoothNoise2D(uv + 4.0 * s, seed);
}

vec3 colour(float patt, vec2 distortion1, vec2 distortion2) {
  vec3 col = vec3(
    patt * distortion2.x,
    patt * distortion2.y,
    patt * distortion1.x * 2.0
  );

  // Ramp the contrast a little, as in the original.
  col = col * col * 2.0;

  return col;
}

void main() {
  // The pen adds 0.05 to u_time each frame at 60fps, then scales by 0.1,
  // i.e. 0.3 units per second.
  float t = uTime * 0.3;

  vec2 uv = (gl_FragCoord.xy - uRes.xy * 0.5) / uRes.y;
  uv *= 3.5;

  vec2 q = vec2(0.0);
  vec2 r = vec2(0.0);

  float patt = pattern(uv, 73156.8473192, t, q, r);
  vec3 col = colour(patt, q, r);

  gl_FragColor = vec4(col, 1.0);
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

const buildProgram = (gl, fragmentSource) => {
  const program = gl.createProgram();
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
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

const currentTheme = () =>
  document.documentElement.getAttribute("data-theme") || "dark";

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

    let program = null;
    let uniforms = {};
    let activeSource = null;

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );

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
      gl.uniform1f(uniforms.time, clampedTime);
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
      gl.uniform2f(uniforms.res, pixelWidth, pixelHeight);
    };

    const applyTheme = () => {
      const theme = currentTheme();
      const cyber = theme === "cyberpunk";
      const lofi = theme === "lofi";
      const redOak = theme === "garden";
      const synthwave = theme === "synthwave";
      const source = cyber
        ? FRAG_CYBERPUNK
        : lofi
          ? FRAG_LOFI
          : redOak
            ? FRAG_RED_OAK
            : synthwave
              ? FRAG_SYNTHWAVE
              : FRAG_FILIGREE;

      if (source !== activeSource) {
        try {
          const next = buildProgram(gl, source);
          gl.useProgram(next);
          const position = gl.getAttribLocation(next, "aPos");
          gl.enableVertexAttribArray(position);
          gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
          if (program) gl.deleteProgram(program);
          program = next;
          activeSource = source;
          uniforms = {
            res: gl.getUniformLocation(next, "uRes"),
            time: gl.getUniformLocation(next, "uTime"),
            deep: gl.getUniformLocation(next, "uDeep"),
            accent: gl.getUniformLocation(next, "uAccent"),
            light: gl.getUniformLocation(next, "uLight"),
          };
          resize();
        } catch (error) {
          console.warn("[HeroShader] theme shader failed:", error.message);
          // Keep whatever was on screen rather than blanking the hero.
        }
      }

      if (!cyber && !lofi && !synthwave) {
        const [r, g, b] = readAccent();
        // Deep backdrop: near-black with just a trace of the accent hue.
        gl.uniform3f(uniforms.deep, r * 0.06 + 0.016, g * 0.06 + 0.024, b * 0.06 + 0.038);
        gl.uniform3f(uniforms.accent, r, g, b);
        // Highlights cool towards white so the filaments glow instead of clipping.
        gl.uniform3f(
          uniforms.light,
          r + (0.86 - r) * 0.62,
          g + (0.95 - g) * 0.62,
          b + (1.0 - b) * 0.62,
        );
      }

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
    try {
      applyTheme();
      resize();
      draw();
    } catch (error) {
      console.warn("[HeroShader] WebGL setup failed:", error.message);
      canvas.dataset.tkShader = "error";
      canvas.style.display = "none";
      probe.remove();
      gl.deleteBuffer(buffer);
      if (program) gl.deleteProgram(program);
      return undefined;
    }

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
      if (program) gl.deleteProgram(program);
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
