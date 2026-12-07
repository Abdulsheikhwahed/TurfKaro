/* ---------------------------------------------------------------------------
 * turfkaro intro — drop-in opening sequence.
 *
 * Install: put ONE script tag as the first child of <body>:
 *
 *     <script src="intro.js"></script>
 *
 * Options (data attributes on that tag):
 *     data-mode="session"  play once per browser session  (default)
 *     data-mode="always"   play on every page load
 *
 * No dependencies, no network requests: the logo is inline SVG baked into this
 * file, injected before the page paints, so there is no flash of unstyled
 * content. If this script fails to run, the site simply loads normally.
 *
 * Skip: click, tap, Enter, Space or Escape.
 * Respects prefers-reduced-motion.
 * ------------------------------------------------------------------------- */
(function () {
  'use strict';

  var script = document.currentScript ||
    (function () { var s = document.getElementsByTagName('script'); return s[s.length - 1]; })();

  var mode = (script && script.getAttribute('data-mode')) || 'session';
  var KEY = 'tk-intro-seen';

  // ?intro (or ?intro=1) always replays, handy for previewing
  var force = /(^|[?&])intro(=1|&|$)/.test(window.location.search);

  if (mode === 'session' && !force) {
    try { if (sessionStorage.getItem(KEY) === '1') return; } catch (e) { /* private mode */ }
  }

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="3 4 147 38" width="147" height="38" class="logo play" role="img" aria-label="turfkaro"><defs><clipPath id="word-wipe"><rect class="wipe-rect" x="40.5" y="4" width="109.0" height="38"/></clipPath></defs><g class="piece piece--mark"><path stroke="#b6f23c" stroke-width="0.5" stroke-linejoin="round" stroke-linecap="round" d="M 12.207 6.992 C 8.838 8.521, 7.483 9.914, 5.915 13.459 C 4.193 17.351, 4.074 18.561, 5.053 22.195 C 6.356 27.036, 10.275 33.030, 15.256 37.802 L 18.703 41.105 23.694 35.644 C 26.439 32.641, 29.492 28.482, 30.479 26.403 C 34.269 18.416, 31.817 10.182, 24.684 6.943 C 19.427 4.557, 17.558 4.564, 12.207 6.992" fill="#b6f23c" fill-rule="evenodd"/><path stroke="#0b3d2e" stroke-width="0.5" stroke-linejoin="round" stroke-linecap="round" d="M 13.262 12.529 C 10.564 14.419, 9.336 20.248, 10.909 23.700 C 12.030 26.161, 12.136 26.187, 14.035 24.468 C 16.806 21.960, 16.487 19.361, 13.250 18.072 C 11.016 17.183, 10.940 17.061, 12.846 17.421 C 16.468 18.104, 18 17.055, 18 13.893 C 18 10.641, 16.552 10.224, 13.262 12.529 M 19 13.893 C 19 17.055, 20.532 18.104, 24.154 17.421 C 26.060 17.061, 25.984 17.183, 23.750 18.072 C 20.688 19.291, 20.292 21.491, 22.594 24.500 L 24.124 26.500 25.638 24.500 C 27.740 21.725, 26.781 15.051, 23.952 12.760 C 20.723 10.145, 19 10.539, 19 13.893 M 4.079 21.583 C 4.127 22.748, 4.364 22.985, 4.683 22.188 C 4.972 21.466, 4.936 20.603, 4.604 20.271 C 4.272 19.939, 4.036 20.529, 4.079 21.583 M 15.598 24.163 C 13.613 26.998, 14.370 28, 18.500 28 C 22.630 28, 23.387 26.998, 21.402 24.163 C 19.476 21.414, 17.524 21.414, 15.598 24.163 M 14 37.500 C 15.866 39.425, 17.617 41, 17.892 41 C 18.167 41, 16.866 39.425, 15 37.500 C 13.134 35.575, 11.383 34, 11.108 34 C 10.833 34, 12.134 35.575, 14 37.500 M 21.437 38.250 L 18.500 41.500 21.750 38.563 C 23.538 36.948, 25 35.485, 25 35.313 C 25 34.540, 24.175 35.221, 21.437 38.250" fill="#0b3d2e" fill-rule="evenodd"/></g><g class="piece piece--word"><path stroke="#b6f23c" stroke-width="0.5" stroke-linejoin="round" stroke-linecap="round" d="M 92 21 C 92 29.933, 92.019 30, 94.500 30 C 96.721 30, 97 29.583, 97 26.262 L 97 22.524 99.660 26.262 C 101.663 29.078, 103.020 30, 105.160 30 C 106.722 30, 108 29.838, 108 29.641 C 108 29.443, 106.461 27.337, 104.581 24.961 L 101.161 20.640 104.701 16.320 L 108.241 12 105.193 12 C 102.946 12, 101.472 12.854, 99.584 15.250 L 97.022 18.500 97.011 15.250 C 97.002 12.453, 96.652 12, 94.500 12 C 92.019 12, 92 12.067, 92 21 M 111.968 16.223 C 110.055 16.916, 108 20.661, 108 23.454 C 108 24.183, 108.831 25.805, 109.847 27.059 C 111.294 28.846, 112.919 29.414, 117.347 29.679 L 123 30.019 123 22.500 L 123 14.981 118.482 15.241 C 115.998 15.383, 113.066 15.825, 111.968 16.223 M 125 22.500 C 125 29.833, 125.056 30, 127.500 30 C 129.749 30, 130 29.599, 130 26.008 C 130 23.100, 130.543 21.678, 132 20.768 C 133.100 20.081, 134 18.675, 134 17.643 C 134 16.259, 133.475 15.904, 132 16.290 C 130.900 16.577, 130 16.405, 130 15.906 C 130 15.408, 128.875 15, 127.500 15 C 125.056 15, 125 15.167, 125 22.500 M 140 15.719 C 134.891 17.564, 133.237 24.094, 137.013 27.512 C 141.556 31.623, 149 28.511, 149 22.500 C 149 17.962, 144.072 14.249, 140 15.719" fill="#b6f23c" fill-rule="evenodd"/><path stroke="#f1f5f9" stroke-width="0.5" stroke-linejoin="round" stroke-linecap="round" d="M 85.750 11.080 C 84.787 11.641, 84 12.704, 84 13.443 C 84 15.384, 81.412 16.089, 76.921 15.371 L 73 14.744 73 22.372 C 73 29.796, 73.065 30, 75.445 30 C 77.653 30, 77.920 29.539, 78.195 25.250 C 78.455 21.197, 78.830 20.453, 80.750 20.180 C 82.829 19.885, 83 20.245, 83 24.930 C 83 29.671, 83.162 30, 85.500 30 C 87.833 30, 88 29.667, 88 25 C 88 22.250, 88.424 20, 88.943 20 C 89.461 20, 89.868 17.750, 89.847 15 C 89.807 9.856, 89.067 9.148, 85.750 11.080 M 41 14 C 41 15.467, 41.667 16, 43.500 16 C 45.929 16, 46 16.200, 46 23 C 46 29.800, 46.071 30, 48.500 30 C 50.929 30, 51 29.800, 51 23 C 51 16.667, 51.190 16, 53 16 C 54.333 16, 55 15.333, 55 14 C 55 12.190, 54.333 12, 48 12 C 41.667 12, 41 12.190, 41 14 M 56.015 19.250 C 56.038 25.839, 57.843 28.500, 62.292 28.500 C 64.332 28.500, 66.001 28.837, 66.001 29.250 C 66 29.663, 66.900 30, 68 30 C 69.822 30, 70 29.333, 70 22.500 C 70 15.667, 69.822 15, 68 15 C 66.310 15, 66 15.667, 66 19.300 C 66 21.665, 65.471 24.129, 64.824 24.776 C 62.836 26.764, 61 24.171, 61 19.378 C 61 15.375, 60.786 15, 58.500 15 C 56.223 15, 56.001 15.379, 56.015 19.250" fill="#f1f5f9" fill-rule="evenodd"/></g><rect class="caret" x="40.5" y="9" width="1.2" height="22" rx="0.6" aria-hidden="true"/></svg>`;

  var STYLE = `
  html.tk-lock, html.tk-lock body { overflow: hidden !important; }

  .tk-intro {
    position: fixed;
    inset: 0;
    z-index: 2147483000;
    display: grid;
    place-items: center;
    background: #0f110f;
    opacity: 1;
    transition: opacity 550ms ease;
    -webkit-tap-highlight-color: transparent;
    touch-action: none;
  }
  .tk-intro::before {
    content: "";
    position: absolute;
    inset: 0;
    background:
      radial-gradient(58% 54% at 50% 47%, rgba(182, 242, 60, .07), transparent 70%),
      radial-gradient(120% 120% at 50% 0%, #12160f, #090b09 60%, #060706);
    pointer-events: none;
  }
  .tk-intro.is-out { opacity: 0; pointer-events: none; }

  .tk-intro .tk-glow {
    position: absolute;
    width: min(78vw, 760px);
    aspect-ratio: 1;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(182, 242, 60, .30), rgba(182, 242, 60, .07) 45%, transparent 68%);
    filter: blur(34px);
    opacity: 0;
    pointer-events: none;
  }

  .tk-intro .logo {
    position: relative;
    display: block;
    width: min(74vw, 660px);
    height: auto;
    overflow: visible;
    transform-box: view-box;
  }

  .tk-intro .piece { transform-box: view-box; }

  .tk-intro .piece--mark {
    transform-origin: 18.5px 23px;
    transform: scale(1);
    filter: drop-shadow(0 0 10px rgba(182, 242, 60, .26));
  }

  .tk-intro .piece--word { clip-path: url(#tk-word-wipe); }

  .tk-intro .wipe-rect {
    transform-box: fill-box;
    transform-origin: left center;
    transform: scaleX(0);
  }

  .tk-intro .caret {
    fill: #b6f23c;
    opacity: 0;
    transform-box: fill-box;
    transform-origin: left center;
    pointer-events: none;
  }

  .tk-intro .tk-hint {
    position: absolute;
    bottom: 7vh;
    font: 500 11.5px/1 ui-sans-serif, system-ui, "Segoe UI", sans-serif;
    letter-spacing: .14em;
    text-transform: uppercase;
    color: rgba(230, 255, 200, .30);
    opacity: 0;
    animation: tkHint 500ms ease 900ms forwards;
    pointer-events: none;
  }
  @keyframes tkHint { to { opacity: 1; } }

  .tk-intro.play .tk-glow {
    animation: tkGlowIn 900ms ease-out 120ms both,
               tkBreathe 4.6s ease-in-out 1.5s infinite;
  }
  .tk-intro.play .piece--mark {
    animation: tkMarkIn 780ms cubic-bezier(.22, 1.22, .36, 1) 60ms both;
  }
  .tk-intro.play .wipe-rect {
    animation: tkWipeIn 640ms cubic-bezier(.62, .04, .3, 1) 430ms both;
  }
  .tk-intro.play .caret {
    animation: tkCaretRun 640ms cubic-bezier(.62, .04, .3, 1) 430ms both;
  }

  @keyframes tkMarkIn {
    0%   { opacity: 0; transform: scale(.42) rotate(-16deg); filter: blur(6px) drop-shadow(0 0 0 rgba(182,242,60,0)); }
    62%  { opacity: 1; transform: scale(1.085) rotate(2.5deg); filter: blur(0) drop-shadow(0 0 12px rgba(182,242,60,.34)); }
    82%  { transform: scale(.975) rotate(-1.2deg); }
    100% { opacity: 1; transform: scale(1) rotate(0deg); filter: blur(0) drop-shadow(0 0 8px rgba(182,242,60,.26)); }
  }
  @keyframes tkWipeIn   { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  @keyframes tkCaretRun {
    0%   { opacity: 0; transform: translateX(0); }
    8%   { opacity: 1; }
    86%  { opacity: 1; }
    100% { opacity: 0; transform: translateX(107px); }
  }
  @keyframes tkGlowIn   { from { opacity: 0; transform: scale(.65); } to { opacity: .38; transform: scale(1); } }
  @keyframes tkBreathe  {
    0%, 100% { opacity: .30; transform: scale(.98); }
    50%      { opacity: .50; transform: scale(1.04); }
  }

  @media (prefers-reduced-motion: reduce) {
    .tk-intro .tk-glow { opacity: .34; animation: none !important; }
    .tk-intro .piece--mark { animation: none !important; }
    .tk-intro .wipe-rect { transform: scaleX(1); animation: none !important; }
    .tk-intro .caret { display: none; }
    .tk-intro .tk-hint { animation: none; opacity: 1; }
  }
  `;

  var svg = LOGO.replace(/word-wipe/g, 'tk-word-wipe')
    .replace(/\sclass="logo play"/, ' class="logo"')
    .replace(/\n\s*/g, '');

  var overlay = document.createElement('div');
  overlay.className = 'tk-intro';
  overlay.setAttribute('role', 'presentation');
  overlay.innerHTML =
    '<div class="tk-glow"></div>' + svg +
    '<span class="tk-hint">click to skip</span>';

  var style = document.createElement('style');
  style.textContent = STYLE;

  var done = false;

  function onKey(e) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape' || e.key === 'Spacebar') {
      finish();
    }
  }

  function finish() {
    if (done) return;
    done = true;

    document.removeEventListener('keydown', onKey);
    overlay.classList.add('is-out');
    document.documentElement.classList.remove('tk-lock');

    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}

    window.setTimeout(function () {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (style.parentNode) style.parentNode.removeChild(style);
    }, 600);
  }

  function start() {
    document.documentElement.classList.add('tk-lock');
    document.head.appendChild(style);
    document.body.insertBefore(overlay, document.body.firstChild);

    // next frame, so the browser doesn't collapse the initial state
    requestAnimationFrame(function () {
      overlay.classList.add('play');
    });

    overlay.addEventListener('click', finish);
    document.addEventListener('keydown', onKey);

    window.setTimeout(finish, reduce ? 700 : 2050);
  }

  if (document.body) {
    start();
  } else {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  }
})();
