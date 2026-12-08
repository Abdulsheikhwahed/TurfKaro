// Shared command-center dashboard primitives.
// Used by both OwnerDashboard and AdminDashboard so the two sides stay
// visually identical and follow the active theme automatically.

export const DAY = 24 * 60 * 60 * 1000;

export const BAR_SHADES = [
  "bg-primary",
  "bg-secondary",
  "bg-accent",
  "bg-info",
  "bg-warning",
];

export const TONES = [
  { top: "border-t-primary", spark: "text-primary" },
  { top: "border-t-secondary", spark: "text-secondary" },
  { top: "border-t-accent", spark: "text-accent" },
  { top: "border-t-info", spark: "text-info" },
];

export const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString("en-IN")}`;

export const compact = (n) => {
  const v = Number(n) || 0;
  if (v >= 100000) return `${+(v / 100000).toFixed(1)}L`;
  if (v >= 1000) return `${+(v / 1000).toFixed(1)}k`;
  return `${Math.round(v)}`;
};

export const niceMax = (value) => {
  if (value <= 0) return 1000;
  const pow = Math.pow(10, Math.floor(Math.log10(value)));
  return [1, 2, 2.5, 5, 10].find((m) => m * pow >= value) * pow;
};

export const sparkPoints = (values) => {
  if (values.length < 2) return "";
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  return values
    .map((v, i) => {
      const x = 2 + (i * 60) / (values.length - 1);
      const y = 20 - ((v - min) / span) * 16;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
};

export const KpiCard = ({ label, value, sub, badge, spark, tone = TONES[0] }) => (
  <article
    className={`flex flex-col gap-2 rounded-md border border-t-2 border-base-content/10 bg-base-200 p-4 ${tone.top}`}
  >
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-base-content/60">{label}</span>
      {badge && (
        <span className="tk-mono rounded bg-primary px-1.5 py-0.5 text-xs font-semibold tabular-nums text-primary-content">
          {badge}
        </span>
      )}
    </div>
    <div className="flex items-end justify-between gap-2">
      <div className="min-w-0">
        <p className="tk-head truncate text-[28px] font-semibold leading-[34px] tracking-tight tabular-nums">
          {value}
        </p>
        <p className="truncate text-[13px] tabular-nums text-base-content/60">{sub}</p>
      </div>
      {spark && (
        <svg viewBox="0 0 64 24" className={`h-6 w-16 shrink-0 ${tone.spark}`} aria-hidden="true">
          <polyline
            points={spark}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  </article>
);

export const StripCell = ({ label, value, accent }) => (
  <div className="flex min-w-0 flex-col">
    <span className="text-xs font-medium text-base-content/60">{label}</span>
    <span
      className={`tk-head truncate text-xl font-semibold tabular-nums ${
        accent ? "text-primary" : ""
      }`}
    >
      {value}
    </span>
  </div>
);

export const RevenueChart = ({ points, weekly }) => {
  if (points.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-base-content/60">
        No revenue recorded for this period yet.
      </div>
    );
  }

  const top = niceMax(Math.max(...points.map((p) => p.revenue)));
  const left = 65;
  const right = 570;
  const y = (v) => 155 - (v / top) * 135;
  const x = (i) =>
    points.length === 1 ? (left + right) / 2 : left + (i * (right - left)) / (points.length - 1);

  const line = points.map((p, i) => `${x(i).toFixed(1)},${y(p.revenue).toFixed(1)}`).join(" ");
  const area = `M ${x(0).toFixed(1)} 155 L ${line.split(" ").join(" L ")} L ${x(
    points.length - 1
  ).toFixed(1)} 155 Z`;
  const ticks = [0, 1, 2, 3].map((n) => (top / 3) * n);
  const every = Math.ceil(points.length / 7);
  const last = points.length - 1;

  const label = (d) =>
    weekly
      ? d.toLocaleDateString("en-IN", { weekday: "short" })
      : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  return (
    <svg
      viewBox="0 0 600 190"
      className="h-48 w-full overflow-visible text-primary"
      role="img"
      aria-label="Revenue overview line chart"
    >
      <defs>
        <linearGradient id="tkRevGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.32" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {ticks.map((t, i) => (
        <g key={i}>
          <line
            x1="45"
            x2="585"
            y1={y(t)}
            y2={y(t)}
            className="stroke-base-content/15"
            strokeDasharray={i === 0 ? undefined : "4 4"}
          />
          <text
            x="36"
            y={y(t) + 4}
            textAnchor="end"
            className="tk-mono fill-base-content/60 text-[11px]"
          >
            {compact(t)}
          </text>
        </g>
      ))}

      {points.length > 1 && <path d={area} fill="url(#tkRevGrad)" />}
      {points.length > 1 && (
        <polyline
          points={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <circle cx={x(last)} cy={y(points[last].revenue)} r="5" fill="currentColor" />

      {points.map((p, i) =>
        i % every === 0 || i === last ? (
          <text
            key={i}
            x={x(i)}
            y="176"
            textAnchor="middle"
            className="tk-mono fill-base-content/60 text-[11px]"
          >
            {label(p.date)}
          </text>
        ) : null
      )}
    </svg>
  );
};

export const DashboardSkeleton = () => (
  <div className="flex animate-pulse flex-col gap-6">
    <div className="h-16 w-1/2 rounded bg-base-200" />
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-32 rounded-md bg-base-200" />
      ))}
    </div>
    <div className="h-20 rounded-md bg-base-200" />
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="h-72 rounded-md bg-base-200 lg:col-span-7" />
      <div className="h-72 rounded-md bg-base-200 lg:col-span-5" />
    </div>
  </div>
);
