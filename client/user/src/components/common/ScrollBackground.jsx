import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";

/* ---------- Sports icons (simple line art, colored by the theme) ---------- */
const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 3.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

const Football = (props) => (
  <svg viewBox="0 0 100 100" {...props}>
    <g {...stroke}>
      <circle cx="50" cy="50" r="44" />
      <path d="M50 36L63.3 45.7L58.2 61.3H41.8L36.7 45.7Z" fill="currentColor" />
      <path d="M50 36V6M63.3 45.7L91.8 36.4M58.2 61.3L75.9 85.6M41.8 61.3L24.1 85.6M36.7 45.7L8.2 36.4" />
    </g>
  </svg>
);

const CricketBall = (props) => (
  <svg viewBox="0 0 100 100" {...props}>
    <g {...stroke}>
      <circle cx="50" cy="50" r="42" />
      <path d="M24 22C42 36 42 64 24 78" strokeDasharray="5 6" />
      <path d="M76 22C58 36 58 64 76 78" strokeDasharray="5 6" />
    </g>
  </svg>
);

const CricketBat = (props) => (
  <svg viewBox="0 0 100 100" {...props}>
    <g {...stroke} transform="rotate(35 50 50)">
      <rect x="44" y="4" width="12" height="30" rx="4" />
      <rect x="32" y="34" width="36" height="62" rx="8" />
      <path d="M50 46V84" />
    </g>
  </svg>
);

const Shuttlecock = (props) => (
  <svg viewBox="0 0 100 100" {...props}>
    <g {...stroke}>
      <circle cx="50" cy="82" r="12" fill="currentColor" />
      <path d="M38 72L20 20M62 72L80 20M50 70V20M44 71L35 20M56 71L65 20" />
      <path d="M20 20Q50 6 80 20" />
    </g>
  </svg>
);

const Stumps = (props) => (
  <svg viewBox="0 0 100 100" {...props}>
    <g {...stroke}>
      <path d="M34 22V92M50 22V92M66 22V92" />
      <path d="M34 16H50M50 16H66" />
    </g>
  </svg>
);

/* ---------- Where each icon sits and how it moves ----------
   top / left : position inside the section (percent)
   size       : icon size in pixels
   speed      : how far it drifts per scrolled pixel (negative = rises faster than the page)
   spin       : degrees of rotation per scrolled pixel
   mobile     : false hides it on small screens                       */
const ITEMS = [
  { Icon: Football, top: "4%", left: "4%", size: 96, speed: -0.18, spin: 0.08, mobile: true },
  { Icon: Shuttlecock, top: "10%", left: "86%", size: 84, speed: 0.22, spin: -0.06, mobile: true },
  { Icon: CricketBat, top: "22%", left: "12%", size: 110, speed: 0.3, spin: -0.04, mobile: false },
  { Icon: CricketBall, top: "30%", left: "78%", size: 64, speed: -0.28, spin: 0.12, mobile: true },
  { Icon: Stumps, top: "42%", left: "92%", size: 88, speed: 0.15, spin: 0.03, mobile: false },
  { Icon: Football, top: "50%", left: "6%", size: 70, speed: 0.26, spin: -0.1, mobile: false },
  { Icon: Shuttlecock, top: "58%", left: "40%", size: 60, speed: -0.2, spin: 0.07, mobile: false },
  { Icon: CricketBall, top: "68%", left: "90%", size: 76, speed: 0.18, spin: -0.09, mobile: true },
  { Icon: CricketBat, top: "74%", left: "20%", size: 96, speed: -0.24, spin: 0.05, mobile: true },
  { Icon: Football, top: "86%", left: "70%", size: 100, speed: 0.12, spin: 0.06, mobile: true },
  { Icon: Stumps, top: "90%", left: "34%", size: 72, speed: -0.14, spin: -0.03, mobile: false },
];

const FloatingItem = ({ item, index, still }) => {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, (v) => (still ? 0 : v * item.speed));
  const rotate = useTransform(scrollY, (v) => (still ? 0 : v * item.spin));
  const { Icon } = item;

  return (
    <motion.div
      className={`absolute ${item.mobile ? "" : "hidden md:block"}`}
      style={{ top: item.top, left: item.left, width: item.size, height: item.size, y, rotate }}
    >
      <motion.div
        className="h-full w-full"
        animate={still ? undefined : { y: [0, -14, 0] }}
        transition={{ duration: 5 + (index % 4), repeat: Infinity, ease: "easeInOut" }}
      >
        <Icon className="h-full w-full text-tk-accent opacity-20" />
      </motion.div>
    </motion.div>
  );
};

/* Put this inside a `relative overflow-hidden` section.
   It fills the section and sits behind the content. */
const ScrollBackground = () => {
  const reduce = useReducedMotion();

  return (
    <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
      {ITEMS.map((item, i) => (
        <FloatingItem key={i} item={item} index={i} still={!!reduce} />
      ))}
    </div>
  );
};

export default ScrollBackground;
