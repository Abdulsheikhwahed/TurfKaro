import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { ArrowUpRight, Inbox, Star, Users } from "lucide-react";
import useDashboardData from "@hooks/admin/useDashboardData";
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

const statusClass = (status) => {
  if (status === "confirmed") return "cc-status cc-status-success";
  if (status === "cancelled") return "cc-status cc-status-error";
  if (status === "refunded") return "cc-status cc-status-warning";
  return "cc-status cc-status-neutral";
};

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";

const AdminDashboard = () => {
  const { data, loading, error } = useDashboardData();
  const displayName = useSelector(
    (state) => state?.auth?.user?.name || state?.auth?.name || ""
  );
  const [period, setPeriod] = useState("weekly");
  const weekly = period === "weekly";
  const days = weekly ? 7 : 30;

  const {
    totalUsers = 0,
    totalOwners = 0,
    totalTurfs = 0,
    totalBookings = 0,
    pendingRequests = 0,
    rejectedRequests = 0,
    newUsers = 0,
    totalRevenue = 0,
    bookingHistory = [],
    bookingsPerTurf = [],
    status = {},
    recentBookings = [],
    pendingOwnerList = [],
  } = data || {};

  const series = useMemo(
    () =>
      (bookingHistory || [])
        .map((item) => ({
          date: new Date(`${item.date}T00:00:00`),
          revenue: Number(item.amount) || 0,
          bookings: Number(item.bookings) || 0,
        }))
        .filter((p) => !Number.isNaN(p.date.getTime()))
        .sort((a, b) => a.date - b.date),
    [bookingHistory]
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
  if (!data) return null;

  const currentTotal = current.reduce((sum, p) => sum + p.revenue, 0);
  const previousTotal = previous.reduce((sum, p) => sum + p.revenue, 0);
  const delta = previousTotal > 0 ? ((currentTotal - previousTotal) / previousTotal) * 100 : null;
  const deltaBadge = delta === null ? null : `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}%`;

  const periodBookings = current.reduce((sum, p) => sum + p.bookings, 0);

  const turfRows = [...(bookingsPerTurf || [])].slice(0, 5);
  const turfMax = Math.max(1, ...turfRows.map((t) => Number(t.revenue) || 0));

  return (
    <div className="flex flex-col gap-6">
      {/* Welcome */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="tk-head text-2xl font-semibold tracking-tight sm:text-[28px] sm:leading-[34px]">
            {displayName ? `Welcome back, ${displayName}` : "Welcome back, Administrator"}
          </h1>
          <p className="text-[13px] text-base-content/60">
            Here&apos;s what&apos;s happening across the TurfKaro platform today.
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
      </section>

      {/* KPI cards */}
      <section
        aria-label="Platform numbers"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          tone={TONES[0]}
          label="Total Revenue"
          value={inr(currentTotal)}
          sub={
            previousTotal > 0
              ? `vs ${inr(previousTotal)} prev. period`
              : `${inr(totalRevenue)} all time`
          }
          badge={deltaBadge}
          spark={sparkPoints(current.map((p) => p.revenue))}
        />
        <KpiCard
          tone={TONES[1]}
          label="Registered Users"
          value={Number(totalUsers).toLocaleString("en-IN")}
          sub={newUsers > 0 ? `+${newUsers} new this month` : "across the platform"}
          badge={newUsers > 0 ? `+${newUsers}` : null}
        />
        <KpiCard
          tone={TONES[2]}
          label="Active Turfs"
          value={Number(totalTurfs).toLocaleString("en-IN")}
          sub={`${totalOwners} ${totalOwners === 1 ? "owner" : "owners"} onboard`}
        />
        <KpiCard
          tone={TONES[3]}
          label="Total Bookings"
          value={Number(totalBookings).toLocaleString("en-IN")}
          sub={`${periodBookings} in the last ${days} days`}
        />
      </section>

      {/* Status strip */}
      <section
        aria-label="Platform snapshot"
        className="grid grid-cols-2 gap-4 rounded-md border border-primary/20 bg-primary/10 p-4 lg:grid-cols-4"
      >
        <StripCell label="Confirmed bookings" value={Number(status.confirmed || 0)} accent />
        <StripCell label="Pending requests" value={Number(pendingRequests)} />
        <StripCell label="Rejected requests" value={Number(rejectedRequests)} />
        <StripCell label="New users (30d)" value={Number(newUsers)} />
      </section>

      {/* Analytics */}
      <section aria-label="Analytics" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <article className="flex flex-col gap-4 rounded-md border border-base-content/10 bg-base-200 p-4 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold">Revenue Overview</h3>
              <p className="text-[13px] text-base-content/60">
                Daily gross revenue across every arena (INR)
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
            <p className="text-[13px] text-base-content/60">Revenue by arena</p>
          </div>

          {turfRows.length === 0 ? (
            <p className="py-6 text-center text-sm text-base-content/60">
              Revenue will show up here once arenas start booking.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {turfRows.map((t, i) => {
                const revenue = Number(t.revenue) || 0;
                const bookings = Number(t.bookings) || 0;
                return (
                  <div key={t.name || i} className="flex flex-col gap-1">
                    <div className="flex justify-between gap-2 text-[13px]">
                      <span className="truncate">{t.name}</span>
                      <span className={`tk-mono shrink-0 tabular-nums ${i === 0 ? "font-semibold" : ""}`}>
                        {inr(revenue)}{" "}
                        <span className="text-base-content/50">({bookings})</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-base-300">
                      <div
                        className={`h-2 rounded-full ${BAR_SHADES[i % BAR_SHADES.length]}`}
                        style={{ width: `${Math.max(4, (revenue / turfMax) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="tk-mono flex items-center justify-between border-t border-base-content/10 pt-2 text-xs text-base-content/60">
            <span>Top {turfRows.length} arenas</span>
            <span>{inr(turfRows.reduce((s, t) => s + (Number(t.revenue) || 0), 0))}</span>
          </div>
        </article>
      </section>

      {/* Recent activity */}
      <section aria-label="Recent activity" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <article className="rounded-md border border-base-content/10 bg-base-200 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-base-content/10 px-4 py-3">
            <div>
              <h3 className="text-base font-semibold">Recent Bookings</h3>
              <p className="text-[13px] text-base-content/60">Latest activity across the platform</p>
            </div>
            <span className="tk-mono rounded bg-base-300 px-2 py-0.5 text-xs text-base-content/70">
              {recentBookings.length}
            </span>
          </div>

          {recentBookings.length === 0 ? (
            <p className="cc-empty">No bookings yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="cc-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Arena</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentBookings.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
                            {initials(b.user)}
                          </span>
                          <span className="truncate">{b.user}</span>
                        </div>
                      </td>
                      <td className="truncate">{b.turf}</td>
                      <td className="tk-mono tabular-nums">{inr(b.totalPrice)}</td>
                      <td>
                        <span className={statusClass(b.status)}>{b.status}</span>
                      </td>
                      <td className="tk-mono whitespace-nowrap text-base-content/60">
                        {new Date(b.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="flex flex-col rounded-md border border-base-content/10 bg-base-200 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-base-content/10 px-4 py-3">
            <div>
              <h3 className="text-base font-semibold">Owner Requests</h3>
              <p className="text-[13px] text-base-content/60">Waiting for approval</p>
            </div>
            <span className="tk-mono rounded bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
              {pendingRequests}
            </span>
          </div>

          {pendingOwnerList.length === 0 ? (
            <div className="cc-empty flex flex-1 flex-col items-center justify-center gap-2">
              <Inbox size={28} className="text-base-content/40" />
              <span>No pending requests.</span>
            </div>
          ) : (
            <ul className="flex flex-1 flex-col divide-y divide-base-content/10">
              {pendingOwnerList.map((req) => (
                <li key={req._id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-base-300 text-[11px] font-semibold text-base-content/70">
                      {initials(req.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold">{req.name}</p>
                      <p className="truncate text-[11px] text-base-content/55">{req.email}</p>
                    </div>
                  </div>
                  <ArrowUpRight size={16} className="shrink-0 text-base-content/40" />
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-between border-t border-base-content/10 px-4 py-2.5 text-xs text-base-content/60">
            <span className="inline-flex items-center gap-1">
              <Users size={13} /> {totalOwners} owners
            </span>
            <span className="inline-flex items-center gap-1">
              <Star size={13} /> {rejectedRequests} rejected
            </span>
          </div>
        </article>
      </section>
    </div>
  );
};

export default AdminDashboard;
