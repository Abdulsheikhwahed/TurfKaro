import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowDown, ChevronLeft, ChevronRight } from "lucide-react";
import Footer from "../components/layout/Footer";
import TurfExplorer from "../components/turf/TurfExplorer";
import ScrollBackground from "../components/common/ScrollBackground";
import HeroShader from "../components/common/HeroShader";
import HeroGradient from "../components/common/HeroGradient";
import useActiveTheme from "../theme/useActiveTheme";
import "../styles/hero-aurora.css";
import "../styles/hero-gradient.css";

import banner1 from "/banner-1.png";
import banner2 from "/banner-2.jpeg";
import banner3 from "/banner-3.jpeg";

const slides = [banner1, banner2, banner3];

/* ---------- Hero background ----------
   "shader"  live WebGL background (default): accent filigree for most themes,
             with special effects for cyberpunk, lofi, Red Oak (garden) and
             synthwave; the sunset theme swaps in the pointer-driven CSS
             gradient instead
   "aurora"  pure CSS blurred blobs, also theme-aware and lighter on the GPU
   "video"   the 10s /hero.mp4 loop (falls back to the photo slider)

   Whichever you pick, the CSS aurora is shown until the shader is ready and
   stays as the fallback if WebGL is unavailable. */
const HERO_BACKGROUND = "shader";

const HERO_VIDEO_MP4 = "/hero.mp4"; // 10-second loop, 720p, ~0.76 MB
const HERO_VIDEO_WEBM = ""; // optional smaller WebM copy
const HERO_POSTER = banner1;

const TURF_TABS = [
  { id: "featured", label: "Featured" },
  { id: "top-rated", label: "Top Rated" },
  { id: "near-you", label: "Near You" },
];

const TURF_TAB_COPY = {
  featured: {
    title: "Featured Turfs",
    subtitle: "Handpicked arenas to get you playing.",
  },
  "top-rated": {
    title: "Top Rated Turfs",
    subtitle: "The grounds players rate the highest.",
  },
  "near-you": {
    title: "Turfs Near You",
    subtitle: "Closest grounds first, based on your location.",
  },
};

const Home = () => {
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
  const turfCount = useSelector((state) => state.turf.turfs.length);
  const [current, setCurrent] = useState(0);
  const [turfTab, setTurfTab] = useState("featured");
  const [videoFailed, setVideoFailed] = useState(false);
  const [shaderReady, setShaderReady] = useState(false);
  const location = useLocation();
  const theme = useActiveTheme();
  const isSunset = theme === "sunset";

  const isShader = HERO_BACKGROUND === "shader";
  const isAurora = HERO_BACKGROUND === "aurora";
  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const useVideo =
    HERO_BACKGROUND === "video" &&
    Boolean(HERO_VIDEO_MP4 || HERO_VIDEO_WEBM) &&
    !videoFailed &&
    !reduceMotion;
  const showSlides = HERO_BACKGROUND === "video" && !useVideo;

  // Cycle the photo slider only when it is the active background.
  useEffect(() => {
    if (!showSlides) return undefined;
    const id = setInterval(() => setCurrent((i) => (i + 1) % slides.length), 5000);
    return () => clearInterval(id);
  }, [showSlides]);

  const go = (i) => setCurrent((i + slides.length) % slides.length);

  const scrollToTurfs = () =>
    document.getElementById("turfs")?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });

  // Deep links such as /#turfs (and the old /turfs redirect) land on the
  // merged home page and glide down to the turf section.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (location.hash === "#turfs") {
        document.getElementById("turfs")?.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "start",
        });
      } else if (!location.hash) {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [location.key, location.hash, reduceMotion]);

  return (
    <div className="min-h-screen font-ui text-tk-text">
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-2 sm:px-6">
        <div className="relative isolate flex min-h-[520px] items-center overflow-hidden rounded-[2rem] border border-tk-border bg-[#070A0E]">
          <style>{`
            @keyframes tk-kenburns { from { transform: scale(1); } to { transform: scale(1.12); } }
            .tk-kenburns { animation: tk-kenburns 8s ease-out forwards; }
            @media (prefers-reduced-motion: reduce) { .tk-kenburns { animation: none; } }
          `}</style>

          {isShader ? (
            <>
              {!shaderReady && (
                <div className="tk-aurora" aria-hidden="true">
                  <span className="tk-aurora__blob tk-aurora__blob--1" />
                  <span className="tk-aurora__blob tk-aurora__blob--2" />
                  <span className="tk-aurora__blob tk-aurora__blob--3" />
                </div>
              )}
              <div
                aria-hidden="true"
                className={`absolute inset-0 -z-20 h-full w-full ${
                  isSunset ? "hidden" : ""
                }`}
              >
                <HeroShader
                  className="h-full w-full"
                  onReady={() => setShaderReady(true)}
                />
              </div>
              {isSunset && (
                <HeroGradient className="absolute inset-0 -z-20" />
              )}
            </>
          ) : isAurora ? (
            <div className="tk-aurora" aria-hidden="true">
              <span className="tk-aurora__blob tk-aurora__blob--1" />
              <span className="tk-aurora__blob tk-aurora__blob--2" />
              <span className="tk-aurora__blob tk-aurora__blob--3" />
            </div>
          ) : useVideo ? (
            <video
              className="absolute inset-0 -z-20 h-full w-full object-cover"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              poster={HERO_POSTER}
              aria-hidden="true"
              onError={() => setVideoFailed(true)}
            >
              {HERO_VIDEO_WEBM && <source src={HERO_VIDEO_WEBM} type="video/webm" />}
              {HERO_VIDEO_MP4 && <source src={HERO_VIDEO_MP4} type="video/mp4" />}
            </video>
          ) : (
            slides.map((src, i) => (
              <img
                key={src}
                src={src}
                alt=""
                aria-hidden="true"
                className={`absolute inset-0 -z-20 h-full w-full object-cover transition-opacity duration-1000 ${
                  i === current ? "tk-kenburns opacity-100" : "opacity-0"
                }`}
              />
            ))
          )}
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#070A0E] via-[#070A0E]/85 to-[#070A0E]/20" />
          <div
            className="absolute inset-0 -z-10"
            style={{
              background:
                "radial-gradient(60% 70% at 90% 0%, var(--tk-glow), transparent 70%)",
            }}
          />

          <div className="relative max-w-2xl px-8 py-16 md:px-16">
            {turfCount > 0 && (
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs font-semibold tracking-wide text-white">
                <span className="h-2 w-2 rounded-full bg-tk-accent" />
                {turfCount} TURFS READY TO BOOK
              </span>
            )}
            <h1 className="font-display text-5xl leading-tight text-white md:text-7xl">
              Welcome to TurfKaro
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-300">
              Find your perfect multi-sport turf. Lock your evening slot in
              seconds and hit the pitch with your squad.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={scrollToTurfs}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-tk-accent px-6 text-sm font-semibold text-tk-on-accent hover:brightness-95"
              >
                Explore Turfs
                <ArrowDown className="h-4 w-4" />
              </button>
              <Link
                to={isLoggedIn ? "/auth/booking-history" : "/signup"}
                className="inline-flex h-12 items-center rounded-full border border-white/20 bg-white/5 px-6 text-sm font-semibold text-white backdrop-blur hover:bg-white/10"
              >
                {isLoggedIn ? "My Bookings" : "Create account"}
              </Link>
            </div>
          </div>

          {showSlides && (
            <div className="absolute bottom-6 right-6 flex items-center gap-3 md:bottom-8 md:right-10">
              <button
                onClick={() => go(current - 1)}
                aria-label="Previous banner"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur hover:bg-white/20"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-1.5">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrent(i)}
                    aria-label={`Show banner ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      i === current ? "w-6 bg-tk-accent" : "w-1.5 bg-white/40"
                    }`}
                  />
                ))}
              </div>
              <button
                onClick={() => go(current + 1)}
                aria-label="Next banner"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur hover:bg-white/20"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Merged turf explorer: scrolling down from the hero flows straight
          into every turf, with the Featured / Top Rated / Near You tabs plus
          search, sport filters and sorting. */}
      <section id="turfs" className="relative scroll-mt-24 overflow-hidden">
        <ScrollBackground />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <TurfExplorer
            title={TURF_TAB_COPY[turfTab].title}
            subtitle={TURF_TAB_COPY[turfTab].subtitle}
            preset={turfTab}
            tabs={TURF_TABS}
            activeTab={turfTab}
            onTabChange={setTurfTab}
          />
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Home;
