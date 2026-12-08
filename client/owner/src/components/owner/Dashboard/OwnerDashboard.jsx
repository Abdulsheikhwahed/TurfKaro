import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import useOwnerDashboard from "@hooks/owner/useOwnerDashboard";

const DAY = 24 * 60 * 60 * 1000;
const BAR_SHADES = ["bg-primary", "bg-primary/75", "bg-primary/55", "bg-primary/40", "bg-primary/30"];

const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString("en-IN")}`;

const compact = (n) => {
  const v = Number(n) || 0;
  if (v >= 100000) return `${+(v / 100000).toFixed(1)}L`;
  if (v >= 1000) return `${+(v / 1000).toFixed(1)}k`;
  return `${Math.round(v)}`;
};

const niceMax = (value) => {
  if (value <= 0) return 1000;
  const pow = Math.pow(10, Math.floor(Math.log10(value)));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * pow >= value) * pow;
  return step;
};

const sparkPoints = (values) => {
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

const Skeleton = () => (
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

const KpiCard = ({ label, value, sub, badge, spark }) => (
  <article className="flex flex-col gap-2 rounded-md border border-base-content/10 bg-base-200 p-4">
    <div className="flex items-center justify-between">
      <span className="text-xs font-medium text-base-content/60">{label}</span>
      {badge && (
        <span className="tk-mono rounded bg-primary/15 px-1.5 py-0.5 text-xs tabular-nums text-primary">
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
        <svg viewBox="0 0 64 24" className="h-6 w-16 shrink-0 text-primary" aria-hidden="true">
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

const StripCell = ({ label, value, accent }) => (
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

const RevenueChart = ({ points, weekly }) => {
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
  const area = `M ${x(0).toFixed(1)} 155 L ${line.split(" ").join(" L ")} L ${x(points.length - 1).toFixed(1)} 155 Z`;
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
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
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

const OwnerDashboard = () => {
  const { dashboardData, loading, error } = useOwnerDashboard();
  const displayName = useSelector(
    (state) => state?.auth?.user?.name || state?.auth?.name || ""
  );
  const [period, setPeriod] = useState("weekly");
  const weekly = period === "weekly";
  const days = weekly ? 7 : 30;

  const {
    totalBookings = 0,
    totalReviews = 0,
    totalRevenue = 0,
    totalTurfs = 0,
    bookingsPerTurf = [],
    revenueOverTime = [],
  } = dashboardData || {};

  const series = useMemo(
    () =>
      (revenueOverTime || [])
        .map((item) => ({ date: new Date(item._id), revenue: Number(item.revenue) || 0 }))
        .filter((p) => !Number.isNaN(p.date.getTime()))
        .sort((a, b) => a.date - b.date),
    [revenueOverTime]
  );

  const { current, previous } = useMemo(() => {
    if (series.length === 0) return { current: [], previous: [] };
    const anchor = series[series.length - 1].date.getTime();
    return {
      current: series.filter((p) => p.date.getTime() > anchor - days * DAY),
      previous: series.filter(
        (p) => p.date.getTime() <= anchor - days * DAY && p.date.getTime() > anchor - 2 * days * DAY
      ),
    };
  }, [series, days]);

  if (loading) return <Skeleton />;
  if (error) return <div className="alert alert-error shadow-lg">{error}</div>;

  const currentTotal = current.reduce((sum, p) => sum + p.revenue, 0);
  const previousTotal = previous.reduce((sum, p) => sum + p.revenue, 0);
  const delta = previousTotal > 0 ? ((currentTotal - previousTotal) / previousTotal) * 100 : null;
  const deltaBadge = delta === null ? null : `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}%`;

  const bestDay = current.reduce((best, p) => (p.revenue > best ? p.revenue : best), 0);
  const avgBooking = totalBookings > 0 ? totalRevenue / totalBookings : 0;
  const reviewsPerTurf = totalTurfs > 0 ? totalReviews / totalTurfs : 0;

  const turfRows = [...(bookingsPerTurf || [])]
    .sort((a, b) => (b.bookings || 0) - (a.bookings || 0))
    .slice(0, 5);
  const turfMax = Math.max(1, ...turfRows.map((t) => t.bookings || 0));
  const turfSum = (bookingsPerTurf || []).reduce((sum, t) => sum + (t.bookings || 0), 0);

  return (
    <div className="flex flex-col gap-6">
      {/* Welcome */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="tk-head text-2xl font-semibold tracking-tight sm:text-[28px] sm:leading-[34px]">
            {displayName ? `Welcome back, ${displayName}` : "Welcome back"}
          </h1>
          <p className="text-[13px] text-base-content/60">
            Here&apos;s what&apos;s happening across your turf business today.
          </p>
        </div>
        <div className="flex w-fit items-center gap-1 rounded border border-base-content/10 bg-base-200 p-1">
          {[
            ["weekly", "Weekly"],
            ["monthly", "Monthly"],
          ].map(([key, text]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPeriod(key)}
              className={`rounded px-2 py-1 text-xs font-medium ${
                period === key
                  ? "bg-primary text-primary-content"
                  : "text-base-content/60 hover:text-base-content"
              }`}
            >
              {text}
            </button>
          ))}
        </div>
      </section>

      {/* KPI cards */}
      <section
        aria-label="Key numbers"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Total Revenue"
          value={inr(currentTotal)}
          sub={previousTotal > 0 ? `vs ${inr(previousTotal)} prev. period` : `${inr(totalRevenue)} all time`}
          badge={deltaBadge}
          spark={sparkPoints(current.map((p) => p.revenue))}
        />
        <KpiCard
          label="Total Bookings"
          value={Number(totalBookings).toLocaleString("en-IN")}
          sub={`across ${totalTurfs} ${totalTurfs === 1 ? "turf" : "turfs"}`}
        />
        <KpiCard
          label="Active Turfs"
          value={Number(totalTurfs).toLocaleString("en-IN")}
          sub="listed on TurfKaro"
        />
        <KpiCard
          label="Total Reviews"
          value={Number(totalReviews).toLocaleString("en-IN")}
          sub="from your players"
        />
      </section>

      {/* Status strip */}
      <section
        aria-label="Business snapshot"
        className="grid grid-cols-2 gap-4 rounded-md border border-base-content/10 bg-primary/10 p-4 lg:grid-cols-4"
      >
        <StripCell label="Avg. booking value" value={inr(avgBooking)} accent />
        <StripCell label={`Best day (${days} days)`} value={inr(bestDay)} />
        <StripCell label="Busiest turf" value={turfRows[0]?.name || "—"} />
        <StripCell label="Reviews per turf" value={reviewsPerTurf.toFixed(1)} />
      </section>

      {/* Analytics */}
      <section aria-label="Analytics" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <article className="flex flex-col gap-4 rounded-md border border-base-content/10 bg-base-200 p-4 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold">Revenue Overview</h3>
              <p className="text-[13px] text-base-content/60">
                Daily gross revenue across all your turfs (INR)
              </p>
            </div>
            <span className="tk-mono text-xs tabular-nums text-primary">{inr(currentTotal)}</span>
          </div>
          <RevenueChart points={current} weekly={weekly} />
        </article>

        <article className="flex flex-col justify-between gap-4 rounded-md border border-base-content/10 bg-base-200 p-4 lg:col-span-5">
          <div>
            <h3 className="text-base font-semibold">Turf Performance</h3>
            <p className="text-[13px] text-base-content/60">Bookings by turf</p>
          </div>

          {turfRows.length === 0 ? (
            <p className="py-6 text-center text-sm text-base-content/60">
              Bookings will show up here once players start booking.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {turfRows.map((t, i) => {
                const count = t.bookings || 0;
                const share = turfSum > 0 ? Math.round((count / turfSum) * 100) : 0;
                return (
                  <div key={t.name || i} className="flex flex-col gap-1">
                    <div className="flex justify-between gap-2 text-[13px]">
                      <span className="truncate">{t.name}</span>
                      <span className={`tk-mono shrink-0 tabular-nums ${i === 0 ? "text-primary" : ""}`}>
                        {count} ({share}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-base-300">
                      <div
                        className={`h-2 rounded-full ${BAR_SHADES[i]}`}
                        style={{ width: `${Math.max(4, (count / turfMax) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="tk-mono flex items-center justify-between border-t border-base-content/10 pt-2 text-xs text-base-content/60">
            <span>All turfs</span>
            <span>{turfSum} bookings</span>
          </div>
        </article>
      </section>
    </div>
  );
};

export { OwnerDashboard };
export default OwnerDashboard;
