import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import useOwnerDashboard from "@hooks/owner/useOwnerDashboard";
import {
  BAR_SHADES,
  DAY,
  TONES,
  inr,
  sparkPoints,
  KpiCard,
  StripCell,
  RevenueChart,
  DashboardSkeleton,
} from "@components/command/DashboardUI";
import TodayBookings from "./TodayBookings";
import ScanPassModal from "../Bookings/ScanPassModal";
import { ScanLine } from "lucide-react";

const OwnerDashboard = () => {
  const { dashboardData, loading, error, refresh } = useOwnerDashboard();
  const displayName = useSelector(
    (state) => state?.auth?.user?.name || state?.auth?.name || ""
  );
  const [period, setPeriod] = useState("weekly");
  const [scanOpen, setScanOpen] = useState(false);
  const weekly = period === "weekly";
  const days = weekly ? 7 : 30;

  const {
    totalBookings = 0,
    totalReviews = 0,
    totalRevenue = 0,
    totalTurfs = 0,
    bookingsPerTurf = [],
    revenueOverTime = [],
    todaySchedule = [],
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

  if (loading) return <DashboardSkeleton />;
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
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setScanOpen(true)}
            className="inline-flex items-center gap-1.5 rounded bg-primary px-3 py-2 text-sm font-semibold text-primary-content transition hover:brightness-95"
          >
            <ScanLine size={16} />
            Scan QR Code
          </button>
          <div className="flex w-fit items-center gap-1 rounded border border-base-content/10 bg-base-200 p-1">
            {[
              ["weekly", "Weekly"],
              ["monthly", "Monthly"],
            ].map(([key, text]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriod(key)}
                className={`rounded px-2.5 py-1 text-xs font-semibold transition ${
                  period === key
                    ? "bg-primary text-primary-content shadow-sm"
                    : "text-base-content/60 hover:text-base-content"
                }`}
              >
                {text}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* KPI cards */}
      <section
        aria-label="Key numbers"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          tone={TONES[0]}
          label="Total Revenue"
          value={inr(currentTotal)}
          sub={previousTotal > 0 ? `vs ${inr(previousTotal)} prev. period` : `${inr(totalRevenue)} all time`}
          badge={deltaBadge}
          spark={sparkPoints(current.map((p) => p.revenue))}
        />
        <KpiCard
          tone={TONES[1]}
          label="Total Bookings"
          value={Number(totalBookings).toLocaleString("en-IN")}
          sub={`across ${totalTurfs} ${totalTurfs === 1 ? "turf" : "turfs"}`}
        />
        <KpiCard
          tone={TONES[2]}
          label="Active Turfs"
          value={Number(totalTurfs).toLocaleString("en-IN")}
          sub="listed on TurfKaro"
        />
        <KpiCard
          tone={TONES[3]}
          label="Total Reviews"
          value={Number(totalReviews).toLocaleString("en-IN")}
          sub="from your players"
        />
      </section>

      {/* Today's bookings */}
      <TodayBookings bookings={todaySchedule} />

      {/* Status strip */}
      <section
        aria-label="Business snapshot"
        className="grid grid-cols-2 gap-4 rounded-md border border-primary/20 bg-primary/10 p-4 lg:grid-cols-4"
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
            <span className="tk-mono rounded bg-primary px-2 py-0.5 text-xs font-semibold tabular-nums text-primary-content">
              {inr(currentTotal)}
            </span>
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
                      <span className={`tk-mono shrink-0 tabular-nums ${i === 0 ? "font-semibold" : ""}`}>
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

      <ScanPassModal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onVerified={() => refresh()}
      />
    </div>
  );
};

export { OwnerDashboard };
export default OwnerDashboard;
